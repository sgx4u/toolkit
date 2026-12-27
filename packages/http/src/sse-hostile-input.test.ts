import { describe, expect, it } from "vitest";
import * as sseTopic from "./topics/sse.topic.js";

/**
 * The most one call may take. A call whose time grows with the square of the
 * length takes far longer than this on these inputs, so the limit tells that
 * apart from a linear call on a slow machine that also measures coverage.
 */
const timeLimitMs = 2000;
const hostileLength = 100_000;

const hostileTexts = [
    "a".repeat(hostileLength),
    "\n".repeat(hostileLength),
    "\r".repeat(hostileLength),
    "data\n".repeat(hostileLength),
    ":".repeat(hostileLength),
    "data:a\n\n".repeat(20_000),
    `retry: ${"9".repeat(hostileLength)}\n`,
    `data: ${" ".repeat(hostileLength)}\n\n`,
];

/** Runs `run` and checks that it ends in time. */
function timed(run: () => void): void {
    const started = performance.now();
    run();
    expect(performance.now() - started).toBeLessThan(timeLimitMs);
}

describe("hostile input", () => {
    it.each(hostileTexts.map((text) => [text.slice(0, 12), text]))(
        "parses %j in time",
        (_start, text) => {
            timed(() => sseTopic.parseServerSentEvents(text));
            timed(() => sseTopic.formatServerSentEvent({ data: text }));
        },
    );

    it("reads a long line that arrives in small pieces in time", () => {
        const parser = sseTopic.createServerSentEventParser();
        timed(() => {
            for (let count = 0; count < hostileLength; count += 1) {
                parser.feed("abcdefgh");
            }
            parser.flush();
        });
    });

    it("publishes to a long history and reads it in time", async () => {
        const channel = sseTopic.createServerSentEventChannel({
            historySize: 50_000,
        });
        timed(() => {
            for (let count = 0; count < hostileLength; count += 1) {
                channel.publish({ data: "a" });
            }
        });
        channel.close();
        const started = performance.now();
        let count = 0;
        for await (const event of channel.subscribe({ lastEventId: "" })) {
            count += event.data!.length;
        }
        expect(count).toBe(50_000);
        expect(performance.now() - started).toBeLessThan(timeLimitMs);
    });
});
