import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { timeoutAsyncIterable } from "./timeout-async-iterable.js";
import { sleep } from "../sleep/sleep.js";
import { toAsyncIterable } from "../to-async-iterable/to-async-iterable.js";

/** Yields numbers, each after its own wait, and records the close. */
async function* wait(
    durations: readonly number[],
    log: { isClosed: boolean } = { isClosed: false },
): AsyncGenerator<number> {
    try {
        for (const [index, duration] of durations.entries()) {
            await sleep(duration);
            yield index;
        }
    } finally {
        log.isClosed = true;
    }
}

describe("timeoutAsyncIterable", () => {
    // Every timer runs as soon as nothing else is left to do.
    beforeEach(() => {
        vi.useFakeTimers().setTimerTickMode("nextTimerAsync");
    });
    afterEach(() => {
        vi.useRealTimers();
    });

    it("passes on the items of a stream that keeps going", async () => {
        const items: number[] = [];
        for await (const item of timeoutAsyncIterable({
            source: wait([10, 10, 10, 10, 10]),
            idleTimeout: 40,
        })) {
            items.push(item);
        }

        expect(items).toEqual([0, 1, 2, 3, 4]);
    });

    it("rejects with a TimeoutError when the next item takes too long", async () => {
        const items: number[] = [];
        const read = async (): Promise<void> => {
            for await (const item of timeoutAsyncIterable({
                source: wait([0, 100_000]),
                idleTimeout: 10,
            })) {
                items.push(item);
            }
        };

        await expect(read()).rejects.toMatchObject({ name: "TimeoutError" });
        expect(items).toEqual([0]);
    });

    it("does not count slow work in the loop", async () => {
        const items: number[] = [];
        for await (const item of timeoutAsyncIterable({
            source: [1, 2],
            idleTimeout: 5,
        })) {
            await sleep(20);
            items.push(item);
        }

        expect(items).toEqual([1, 2]);
    });

    it("ends with the reason of the signal", async () => {
        const controller = new AbortController();
        const read = async (): Promise<void> => {
            for await (const _item of timeoutAsyncIterable({
                source: wait([0, 100_000]),
                idleTimeout: 10_000,
                signal: controller.signal,
            })) {
                controller.abort("stop");
            }
        };

        await expect(read()).rejects.toBe("stop");
    });

    it("closes the source on an early exit and passes on its error", async () => {
        const log = { isClosed: false };
        for await (const _item of timeoutAsyncIterable({
            source: wait([0, 0], log),
            idleTimeout: 1000,
        })) {
            break;
        }
        expect(log.isClosed).toBe(true);

        async function* broken(): AsyncGenerator<number> {
            yield* [];
            throw new Error("broken");
        }
        await expect(
            timeoutAsyncIterable({
                source: broken(),
                idleTimeout: 1000,
            }).next(),
        ).rejects.toThrow("broken");
    });

    it.each([
        ["a stream", (stream: ReadableStream<number>) => stream],
        ["toAsyncIterable", toAsyncIterable<number>],
    ])("cancels %s that stalls", async (_name, prepare) => {
        const cancel = vi.fn();
        const stalled = new ReadableStream<number>({ cancel });

        await expect(async () => {
            for await (const _item of timeoutAsyncIterable({
                source: prepare(stalled),
                idleTimeout: 5,
            })) {
                // Nothing comes.
            }
        }).rejects.toMatchObject({ name: "TimeoutError" });
        await sleep(1);
        expect(cancel).toHaveBeenCalledTimes(1);
        expect(stalled.locked).toBe(false);
    });

    it("limits the wait for a promise in an array", async () => {
        const read = async (): Promise<number[]> => {
            const items: number[] = [];
            for await (const item of timeoutAsyncIterable({
                source: [Promise.resolve(1), new Promise<number>(() => {})],
                idleTimeout: 20,
            })) {
                items.push(item);
            }

            return items;
        };

        await expect(read()).rejects.toMatchObject({ name: "TimeoutError" });
    });

    it("closes the source when a promise it gave rejects", async () => {
        let isClosed = false;
        function* source(): Generator<Promise<number>> {
            try {
                yield Promise.reject(new Error("down"));
            } finally {
                isClosed = true;
            }
        }
        const iterator = timeoutAsyncIterable({
            source: source(),
            idleTimeout: 1000,
        });

        await expect(iterator.next()).rejects.toThrow("down");
        expect(isClosed).toBe(true);
    });
});
