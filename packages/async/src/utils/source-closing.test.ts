import { describe, expect, it, vi } from "vitest";
import { chunkAsyncIterable } from "../chunk-async-iterable/chunk-async-iterable.js";
import { mapAsyncIterable } from "../map-async-iterable/map-async-iterable.js";
import { mergeAsyncIterables } from "../merge-async-iterables/merge-async-iterables.js";
import { sleep } from "../sleep/sleep.js";
import { timeoutAsyncIterable } from "../timeout-async-iterable/timeout-async-iterable.js";
import { toAsyncIterable } from "../to-async-iterable/to-async-iterable.js";

type ReaderType = (source: AsyncIterable<number>) => AsyncIterable<unknown>;

/** Every function that reads a source, named by its export. */
const readers: [name: string, read: ReaderType][] = [
    ["toAsyncIterable", (source) => toAsyncIterable(source)],
    [
        "mapAsyncIterable",
        (source) => mapAsyncIterable({ source, mapper: (item) => item }),
    ],
    ["chunkAsyncIterable", (source) => chunkAsyncIterable({ source, size: 1 })],
    ["mergeAsyncIterables", (source) => mergeAsyncIterables([source])],
    [
        "timeoutAsyncIterable",
        (source) => timeoutAsyncIterable({ source, idleTimeout: 10 }),
    ],
];

/** A source that gives one item, then ends as told, and tells when it closes. */
function createSource(
    end: () => Promise<IteratorResult<number>>,
    close: () => Promise<unknown>,
): AsyncIterable<number> {
    let isFirst = true;

    return {
        [Symbol.asyncIterator]: () => ({
            next: async () => {
                if (!isFirst) return end();
                isFirst = false;

                return { done: false, value: 1 };
            },
            return: async () => {
                await close();

                return { done: true, value: undefined };
            },
        }),
    };
}

describe.each(readers)(
    "%s closes its source as `for await` does",
    (_, read) => {
        it("not when the source has ended", async () => {
            const close = vi.fn(async () => undefined);
            const source = createSource(
                async () => ({ done: true, value: undefined }),
                close,
            );
            const items: unknown[] = [];
            for await (const item of read(source)) items.push(item);

            expect(items).toHaveLength(1);
            expect(close).not.toHaveBeenCalled();
        });

        it("not when the source has failed", async () => {
            const close = vi.fn(async () => undefined);
            const source = createSource(
                () => Promise.reject(new Error("down")),
                close,
            );
            const items: unknown[] = [];

            await expect(async () => {
                for await (const item of read(source)) items.push(item);
            }).rejects.toThrow("down");
            expect(items).toHaveLength(1);
            expect(close).not.toHaveBeenCalled();
        });

        it("once, and waits for it, when the loop ends early", async () => {
            const close = vi.fn(() => sleep(5));
            const source = createSource(
                async () => ({ done: false, value: 2 }),
                async () => {
                    await close();
                    isClosed = true;
                },
            );
            let isClosed = false;
            for await (const _item of read(source)) {
                // Lets an item that is read ahead arrive.
                await sleep(1);
                break;
            }

            expect(close).toHaveBeenCalledOnce();
            expect(isClosed).toBe(true);
        });
    },
);

describe("a source that ended while the loop was busy", () => {
    it.each<[string, ReaderType]>([
        ["mergeAsyncIterables", (source) => mergeAsyncIterables([source])],
        [
            "mapAsyncIterable",
            (source) =>
                mapAsyncIterable({
                    source,
                    mapper: (item) => item,
                    concurrency: 2,
                }),
        ],
    ])("is not closed by %s, which reads ahead", async (_name, read) => {
        const close = vi.fn(async () => undefined);
        const source = createSource(
            async () => ({ done: true, value: undefined }),
            close,
        );
        for await (const _item of read(source)) {
            await sleep(1);
            break;
        }

        expect(close).not.toHaveBeenCalled();
    });
});

describe("a source that hangs while it is read", () => {
    it.each([
        ["never closes", () => new Promise(() => undefined)],
        // Vitest fails the run on a rejection that nothing handles.
        ["fails to close", () => Promise.reject(new Error("close failed"))],
    ])("does not hold up a timeout when it %s", async (_name, close) => {
        const source = createSource(() => new Promise(() => undefined), close);

        await expect(async () => {
            for await (const _item of timeoutAsyncIterable({
                source,
                idleTimeout: 5,
            })) {
                // Only the end matters here.
            }
        }).rejects.toMatchObject({ name: "TimeoutError" });
        await sleep(1);
    });
});
