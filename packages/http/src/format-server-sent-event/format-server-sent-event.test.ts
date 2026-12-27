import { describe, expect, it } from "vitest";
import { parseServerSentEvents } from "../parse-server-sent-events/parse-server-sent-events.js";
import { formatServerSentEvent } from "./format-server-sent-event.js";

describe("formatServerSentEvent", () => {
    it.each([
        [{ data: "a" }, "data: a\n\n"],
        [{ data: "" }, "data: \n\n"],
        [{ data: "a", event: "message" }, "data: a\n\n"],
        [{ data: "a", event: "" }, "data: a\n\n"],
        [{ data: "a", id: "" }, "id: \ndata: a\n\n"],
        [{ data: "a\n" }, "data: a\ndata: \n\n"],
        [
            { data: "a", event: "x", id: "1", retry: 0 },
            "event: x\nid: 1\nretry: 0\ndata: a\n\n",
        ],
        [{}, "\n"],
    ])("writes %j", (event, text) => {
        expect(formatServerSentEvent(event)).toBe(text);
    });

    it.each(["a", "", " a ", "a\n\nb\n", "👩‍🚀: {}", "\uFEFFa", "data: x"])(
        "is read back as given: %j",
        (data) => {
            const text = formatServerSentEvent({
                data,
                event: " add:1 ",
                id: " 7 ",
            });
            expect(parseServerSentEvents(text)).toEqual([
                { data, event: " add:1 ", id: " 7 " },
            ]);
        },
    );

    it("turns every line end of data into \\n", () => {
        const text = formatServerSentEvent({ data: "a\r\nb\rc" });
        expect(parseServerSentEvents(text)[0]?.data).toBe("a\nb\nc");
    });

    it.each([
        [{ event: "a\nb" }, /event must be a text with no line break/],
        [{ event: "a\rb" }, /event must be/],
        [{ id: "a\nb" }, /id must be a text with no line break and no NUL/],
        [{ id: "a\u0000" }, /id must be/],
        [{ retry: -1 }, /retry must be a whole number of 0 or more/],
        [{ retry: 1.5 }, /retry must be/],
        [{ retry: Number.NaN }, /retry must be/],
        [{ retry: Infinity }, /retry must be/],
    ])("refuses %j", (event, message) => {
        expect(() => formatServerSentEvent(event)).toThrow(RangeError);
        expect(() => formatServerSentEvent(event)).toThrow(message);
    });
});
