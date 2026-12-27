import { describe, expect, it, vi } from "vitest";
import { mapAsyncIterable } from "./map-async-iterable.js";
import { sleep } from "../sleep/sleep.js";

/** Counts from 0 to `count - 1` and records what was read and closed. */
async function* countTo(
    count: number,
    log: { read: number; isClosed: boolean } = { read: 0, isClosed: false },
): AsyncGenerator<number> {
    try {
        for (let item = 0; item < count; item += 1) {
            log.read += 1;
            yield item;
        }
    } finally {
        log.isClosed = true;
    }
}

/** Reads every item into an array. */
async function collect<Item>(source: AsyncIterable<Item>): Promise<Item[]> {
    const items: Item[] = [];
    for await (const item of source) items.push(item);

    return items;
}

describe("mapAsyncIterable", () => {
    it.each([1, 2, 5, 100])(
        "keeps the order with a concurrency of %s",
        async (concurrency) => {
            let active = 0;
            let mostActive = 0;
            const results = await collect(
                mapAsyncIterable({
                    source: countTo(20),
                    mapper: async (item, index) => {
                        active += 1;
                        mostActive = Math.max(mostActive, active);
                        await sleep(item % 3);
                        active -= 1;
                        return [item * 2, index];
                    },
                    concurrency,
                }),
            );

            expect(results).toEqual(
                Array.from({ length: 20 }, (_, item) => [item * 2, item]),
            );
            expect(mostActive).toBeLessThanOrEqual(concurrency);
            if (concurrency > 1) expect(mostActive).toBeGreaterThan(1);
        },
    );

    it("reads a plain iterable and an empty one", async () => {
        const mapper = (item: number): number => item + 1;

        await expect(
            collect(mapAsyncIterable({ source: [1, 2], mapper })),
        ).resolves.toEqual([2, 3]);
        await expect(
            collect(mapAsyncIterable({ source: [], mapper, concurrency: 3 })),
        ).resolves.toEqual([]);
    });

    it("reads at most concurrency items ahead and closes on an early exit", async () => {
        const log = { read: 0, isClosed: false };
        for await (const item of mapAsyncIterable({
            source: countTo(1000, log),
            mapper: (item) => item,
            concurrency: 3,
        })) {
            await sleep(1);
            if (item === 1) break;
        }
        await sleep(1);

        expect(log.read).toBeLessThanOrEqual(5);
        expect(log.isClosed).toBe(true);
    });

    it("gives the results before a failure, then rejects and closes", async () => {
        const log = { read: 0, isClosed: false };
        const seen: number[] = [];
        const read = async (): Promise<void> => {
            for await (const item of mapAsyncIterable({
                source: countTo(10, log),
                mapper: async (item) => {
                    if (item === 2) throw new Error("bad");
                    return item;
                },
                concurrency: 4,
            })) {
                seen.push(item);
            }
        };

        await expect(read()).rejects.toThrow("bad");
        await sleep(1);
        expect(seen).toEqual([0, 1]);
        expect(log.isClosed).toBe(true);
    });

    it("rejects with an error of the source", async () => {
        async function* broken(): AsyncGenerator<number> {
            yield 1;
            throw new Error("source");
        }

        await expect(
            collect(
                mapAsyncIterable({
                    source: broken(),
                    mapper: (item) => item,
                    concurrency: 3,
                }),
            ),
        ).rejects.toThrow("source");
    });

    it("does not hang on an exit while the source is silent", async () => {
        async function* silent(): AsyncGenerator<number> {
            yield 1;
            await new Promise(() => undefined);
        }
        for await (const _item of mapAsyncIterable({
            source: silent(),
            mapper: (item) => item,
            concurrency: 2,
        })) {
            break;
        }
    });

    it.each([0, -1, 1.5, Number.NaN])(
        "throws for concurrency %s",
        async (concurrency) => {
            await expect(
                collect(
                    mapAsyncIterable({
                        source: [1],
                        mapper: (item) => item,
                        concurrency,
                    }),
                ),
            ).rejects.toThrow(
                new RangeError(
                    `mapAsyncIterable: concurrency must be a positive integer or Infinity, received ${concurrency}`,
                ),
            );
        },
    );

    it("maps and reads nothing more after the loop has ended", async () => {
        let reads = 0;
        const source: AsyncIterable<number> = {
            [Symbol.asyncIterator]: () => ({
                next: async () => {
                    reads += 1;
                    const value = reads;
                    await sleep(5);
                    return { done: false, value };
                },
            }),
        };
        const mapped: number[] = [];
        for await (const _item of mapAsyncIterable({
            source,
            mapper: (item) => {
                mapped.push(item);
                return item;
            },
            concurrency: 3,
        })) {
            break;
        }
        const readsAtEnd = reads;
        const mappedAtEnd = [...mapped];
        await sleep(40);

        expect(mapped).toEqual(mappedAtEnd);
        expect(reads).toBe(readsAtEnd);
    });

    it("reads the characters of a string", async () => {
        await expect(
            collect(
                mapAsyncIterable({
                    source: "abc",
                    mapper: (letter) => letter.toUpperCase(),
                }),
            ),
        ).resolves.toEqual(["A", "B", "C"]);
    });

    it("keeps the error of the mapper when closing fails too", async () => {
        const source: AsyncIterable<number> = {
            [Symbol.asyncIterator]: () => ({
                next: async () => ({ done: false, value: 1 }),
                return: async () => {
                    throw new Error("close failed");
                },
            }),
        };

        await expect(
            collect(
                mapAsyncIterable({
                    source,
                    mapper: () => {
                        throw new Error("mapper failed");
                    },
                }),
            ),
        ).rejects.toThrow("mapper failed");
    });

    it("reads one item at a time, and keeps a failure for its place", async () => {
        let reading = 0;
        let mostReading = 0;
        const seen: number[] = [];
        const source: AsyncIterable<number> = {
            [Symbol.asyncIterator]: () => {
                let next = 0;

                return {
                    next: async () => {
                        reading += 1;
                        mostReading = Math.max(mostReading, reading);
                        await sleep(1);
                        reading -= 1;

                        return { done: false, value: next++ };
                    },
                };
            },
        };

        // Vitest fails the run on a rejection that nothing handles.
        await expect(async () => {
            for await (const item of mapAsyncIterable({
                source,
                mapper: async (item) => {
                    if (item === 1) throw new Error("bad");
                    await sleep(15);
                    return item;
                },
                concurrency: 3,
            })) {
                seen.push(item);
            }
        }).rejects.toThrow("bad");
        expect(seen).toEqual([0]);
        expect(mostReading).toBe(1);
    });

    it("asks the source for nothing after its end", async () => {
        const next = vi.fn(async () => ({
            done: next.mock.calls.length > 2,
            value: 1,
        }));
        const source = {
            [Symbol.asyncIterator]: () => ({ next }),
        } as AsyncIterable<number>;
        const mapper = (item: number): number => item;

        await expect(
            collect(mapAsyncIterable({ source, mapper, concurrency: 5 })),
        ).resolves.toEqual([1, 1]);
        expect(next).toHaveBeenCalledTimes(3);
    });
});
