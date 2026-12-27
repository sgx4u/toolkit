import { afterEach, describe, expect, it, vi } from "vitest";
import { chunkAsyncIterable } from "./chunk-async-iterable.js";
import { sleep } from "../sleep/sleep.js";

/** Reads every item into an array. */
async function collect<Item>(source: AsyncIterable<Item>): Promise<Item[]> {
    const items: Item[] = [];
    for await (const item of source) items.push(item);

    return items;
}

describe("chunkAsyncIterable", () => {
    afterEach(() => vi.useRealTimers());

    it("groups items, with the rest in the last group", async () => {
        await expect(
            collect(chunkAsyncIterable({ source: [1, 2, 3, 4, 5], size: 2 })),
        ).resolves.toEqual([[1, 2], [3, 4], [5]]);
        await expect(
            collect(chunkAsyncIterable({ source: [1, 2], size: 2 })),
        ).resolves.toEqual([[1, 2]]);
        await expect(
            collect(chunkAsyncIterable({ source: [], size: 2 })),
        ).resolves.toEqual([]);
    });

    it("gives out a group that waited for maximumWait", async () => {
        vi.useFakeTimers();
        async function* slow(): AsyncGenerator<number> {
            yield 1;
            await sleep(30);
            yield 2;
            await sleep(200);
            yield 3;
        }
        const groups: { at: number; group: number[] }[] = [];
        const started = performance.now();
        const done = (async () => {
            for await (const group of chunkAsyncIterable({
                source: slow(),
                size: 10,
                maximumWait: 100,
            })) {
                groups.push({ at: performance.now() - started, group });
            }
        })();
        await vi.advanceTimersByTimeAsync(1000);
        await done;

        expect(groups).toEqual([
            { at: 100, group: [1, 2] },
            { at: 230, group: [3] },
        ]);
        expect(vi.getTimerCount()).toBe(0);
    });

    it("keeps to maximumWait when the source never pauses", async () => {
        let time = 0;
        const clock = vi
            .spyOn(performance, "now")
            .mockImplementation(() => time);
        async function* busy(): AsyncGenerator<number> {
            for (const item of [1, 2, 3, 4, 5]) {
                yield item;
                time += 50;
            }
        }

        await expect(
            collect(
                chunkAsyncIterable({
                    source: busy(),
                    size: Number.POSITIVE_INFINITY,
                    maximumWait: 100,
                }),
            ),
        ).resolves.toEqual([
            [1, 2, 3],
            [4, 5],
        ]);
        clock.mockRestore();
    });

    it("gives the items read before a failure, then rejects", async () => {
        async function* broken(): AsyncGenerator<number> {
            yield 1;
            yield 2;
            yield 3;
            throw new Error("broken");
        }
        const groups: number[][] = [];
        const read = async (): Promise<void> => {
            for await (const group of chunkAsyncIterable({
                source: broken(),
                size: 2,
            })) {
                groups.push(group);
            }
        };

        await expect(read()).rejects.toThrow("broken");
        expect(groups).toEqual([[1, 2], [3]]);
    });

    it("closes the source on an early exit", async () => {
        let isClosed = false;
        async function* endless(): AsyncGenerator<number> {
            try {
                while (true) yield 1;
            } finally {
                isClosed = true;
            }
        }
        for await (const _group of chunkAsyncIterable({
            source: endless(),
            size: 3,
        })) {
            break;
        }

        expect(isClosed).toBe(true);
    });

    it.each([0, -1, 1.5, Number.NaN])("throws for size %s", async (size) => {
        await expect(
            collect(chunkAsyncIterable({ source: [1, 2], size })),
        ).rejects.toThrow(
            new RangeError(
                `chunkAsyncIterable: size must be a positive integer or Infinity, received ${size}`,
            ),
        );
    });

    it("waits for a full group without maximumWait", async () => {
        async function* slow(): AsyncGenerator<number> {
            yield 1;
            await sleep(5);
            yield 2;
        }

        await expect(
            collect(chunkAsyncIterable({ source: slow(), size: 2 })),
        ).resolves.toEqual([[1, 2]]);
    });

    it("leaves no timer behind after a full group", async () => {
        vi.useFakeTimers();
        await collect(
            chunkAsyncIterable({ source: [1, 2], size: 2, maximumWait: 1000 }),
        );

        expect(vi.getTimerCount()).toBe(0);
    });

    it("keeps a failure for a loop that is busy with a group", async () => {
        vi.useFakeTimers();
        async function* broken(): AsyncGenerator<number> {
            yield 1;
            await sleep(5);
            throw new Error("down");
        }
        const groups: number[][] = [];

        // Vitest fails the run on a rejection that nothing handles.
        const failure = expect(async () => {
            for await (const group of chunkAsyncIterable({
                source: broken(),
                size: 2,
                maximumWait: 1,
            })) {
                groups.push(group);
                await sleep(20);
            }
        }).rejects.toThrow("down");
        await vi.advanceTimersByTimeAsync(30);
        await failure;
        expect(groups).toEqual([[1]]);
    });

    it.each([0, -1, Number.NaN])(
        "does not wait for more items with a maximumWait of %s",
        async (maximumWait) => {
            await expect(
                collect(
                    chunkAsyncIterable({
                        source: [1, 2, 3],
                        size: 10,
                        maximumWait,
                    }),
                ),
            ).resolves.toEqual([[1], [2], [3]]);
        },
    );
});
