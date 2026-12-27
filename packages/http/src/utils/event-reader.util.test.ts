import { describe, expect, it } from "vitest";
import { createEventReader } from "./event-reader.util.js";

describe("createEventReader", () => {
    it("starts from the given id and names the caller in errors", () => {
        const reader = createEventReader({
            functionName: "caller",
            lastEventId: "5",
            maximumEventSize: 10,
        });
        const events: unknown[] = [];
        reader.read("data: a\n\n", (event) => events.push(event));

        expect(events).toEqual([{ event: "message", data: "a", id: "5" }]);
        expect(() => reader.read("x".repeat(11), () => {})).toThrow(
            /^caller: an event must be at most 10 characters/,
        );
        expect(() =>
            createEventReader({ functionName: "caller", maximumEventSize: 0 }),
        ).toThrow(
            "caller: maximumEventSize must be a number above 0, received 0",
        );
    });

    it("drops the id of a block that was not closed when it ends", () => {
        const reader = createEventReader({ functionName: "caller" });
        const events: unknown[] = [];
        reader.read("id: 1\n\nid: 2", (event) => events.push(event));
        expect(reader.lastEventId).toBe("1");
        reader.end((event) => events.push(event));
        expect(reader.lastEventId).toBe("2");
        expect(events).toEqual([]);
    });

    it("keeps a byte order mark that is not at the start", () => {
        const reader = createEventReader({ functionName: "caller" });
        const data: string[] = [];
        for (const text of ["\uFEFFdata: a", "\uFEFFb\n\n"]) {
            reader.read(text, (event) => data.push(event.data));
        }
        expect(data).toEqual(["a\uFEFFb"]);
    });

    it("carries nothing over a reset", () => {
        const reader = createEventReader({
            functionName: "caller",
            maximumEventSize: 20,
        });
        const events: unknown[] = [];
        const push = (event: unknown) => events.push(event);
        reader.read("id: 1\nretry: 5\n\nid: 2\nevent: x\n", push);
        reader.read("data: 123456789\nda", push);
        // The first byte of a character of two.
        reader.read(Uint8Array.of(0xc3), push);
        reader.reset();
        reader.read(
            new TextEncoder().encode("\uFEFFdata: 1234567890\n\n"),
            push,
        );

        expect(events).toEqual([
            { event: "message", data: "1234567890", id: "" },
        ]);
        expect(reader.retry).toBeUndefined();
    });
});
