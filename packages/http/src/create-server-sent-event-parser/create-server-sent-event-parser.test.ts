import { describe, expect, it } from "vitest";
import { createServerSentEventParser } from "./create-server-sent-event-parser.js";

const message = (data: string, id = "") => ({ event: "message", data, id });

describe("createServerSentEventParser", () => {
    it("returns the events each piece finished", () => {
        const parser = createServerSentEventParser();
        expect(parser.feed("data: hel")).toEqual([]);
        expect(parser.feed("lo\n\ndata: a\n\n")).toEqual([
            message("hello"),
            message("a"),
        ]);
    });

    it("keeps the last id and the retry time", () => {
        const parser = createServerSentEventParser();
        expect(parser.lastEventId).toBe("");
        expect(parser.retry).toBeUndefined();

        parser.feed("retry: 250\nid: 4\n");
        expect(parser.retry).toBe(250);
        // The id counts only once a blank line has closed its block.
        expect(parser.lastEventId).toBe("");
        parser.feed("\n");
        expect(parser.lastEventId).toBe("4");
    });

    it.each(["abc", "-1", "1.5", "", "9".repeat(30)])(
        "ignores the retry time %j",
        (value) => {
            const parser = createServerSentEventParser();
            parser.feed(`retry: ${value}\n`);
            expect(parser.retry).toBeUndefined();
        },
    );

    it("flushes the event that no blank line closed", () => {
        const parser = createServerSentEventParser();
        parser.feed("id: 2\ndata: a\ndata: b");
        expect(parser.flush()).toEqual([message("a\nb", "2")]);
        expect(parser.flush()).toEqual([]);
        expect(parser.lastEventId).toBe("2");
        expect(parser.feed("\uFEFFdata: c\n\n")).toEqual([message("c", "2")]);
    });

    it("forgets everything on reset", () => {
        const parser = createServerSentEventParser();
        parser.feed("retry: 5\nid: 2\ndata: a\n\ndata: half");
        parser.feed(new Uint8Array([0xf0, 0x9f]));
        parser.reset();

        expect(parser.lastEventId).toBe("");
        expect(parser.retry).toBeUndefined();
        expect(parser.feed("data: b\n\n")).toEqual([message("b")]);
    });

    it("counts the data so far and the line being read", () => {
        // "data: 12345" is 11 characters, then 6 of data plus a line of 11.
        const parser = createServerSentEventParser({ maximumEventSize: 17 });
        expect(parser.feed("data: 12345\ndata: 12345\n\n")).toEqual([
            message("12345\n12345"),
        ]);
        expect(() => parser.feed("data: 123456\ndata: 12345")).toThrow(
            new RangeError(
                "createServerSentEventParser: an event must be at most 17 characters, received 18 or more",
            ),
        );
        parser.reset();
        expect(parser.feed("data: 1\n\n")).toEqual([message("1")]);
    });

    it.each([
        ["a line that never ends", ["x".repeat(6), "x".repeat(6)]],
        ["data with no blank line", ["data:a\n".repeat(10)]],
        ["a long comment", [`: ${"x".repeat(20)}\n`]],
    ])("stops %s", (_name, pieces) => {
        const parser = createServerSentEventParser({ maximumEventSize: 10 });
        expect(() => pieces.forEach((piece) => parser.feed(piece))).toThrow(
            RangeError,
        );
    });

    it("does not count the events that are finished", () => {
        const parser = createServerSentEventParser({ maximumEventSize: 8 });
        expect(parser.feed("data:a\n\n".repeat(100))).toHaveLength(100);
    });

    it("takes Infinity and refuses a limit that is not above 0", () => {
        const parser = createServerSentEventParser({
            maximumEventSize: Infinity,
        });
        expect(parser.feed("x".repeat(20_000_000))).toEqual([]);
        for (const maximumEventSize of [0, -1, Number.NaN]) {
            expect(() =>
                createServerSentEventParser({ maximumEventSize }),
            ).toThrow(RangeError);
        }
    });

    it("stops an endless line at the default limit", () => {
        const parser = createServerSentEventParser();
        expect(() => parser.feed("x".repeat(10_000_001))).toThrow(RangeError);
    });
});
