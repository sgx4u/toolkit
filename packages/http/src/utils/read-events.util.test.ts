import { describe, expect, it } from "vitest";
import { createEventReader } from "./event-reader.util.js";
import { readEvents } from "./read-events.util.js";

describe("readEvents", () => {
    it("fails when the next piece takes too long", async () => {
        const events = readEvents({
            source: new ReadableStream<string>({
                start: (controller) => controller.enqueue("data: a\n\n"),
            }),
            reader: createEventReader({ functionName: "caller" }),
            idleTimeout: 10,
        });

        await expect(events.next()).resolves.toMatchObject({
            value: { data: "a" },
        });
        await expect(events.next()).rejects.toMatchObject({
            name: "TimeoutError",
        });
    });

    it.each([
        ["a piece", "data: 1\n\ndata: 2\n\n", {}],
        [
            "a piece with an event that is too long",
            "data: 1\n\ndata: 2\n\ndata: 345678\n\n",
            { maximumEventSize: 8 },
        ],
    ])("gives no event after an abort within %s", async (_name, text, more) => {
        const controller = new AbortController();
        const events = readEvents({
            source: [text],
            reader: createEventReader({ functionName: "caller", ...more }),
            signal: controller.signal,
        });

        await expect(events.next()).resolves.toMatchObject({
            value: { data: "1" },
        });
        controller.abort(new Error("stop"));
        await expect(events.next()).rejects.toThrow("stop");
    });
});
