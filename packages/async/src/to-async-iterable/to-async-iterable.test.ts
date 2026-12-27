import { describe, expect, expectTypeOf, it, vi } from "vitest";
import { toAsyncIterable } from "./to-async-iterable.js";

/** Reads every item into an array. */
async function collect<Item>(source: AsyncIterable<Item>): Promise<Item[]> {
    const items: Item[] = [];
    for await (const item of source) items.push(item);

    return items;
}

/** A stream of `items` that reports when it is cancelled. */
function createStream(
    items: readonly number[],
    cancel: () => void = () => undefined,
): ReadableStream<number> {
    let index = 0;

    return new ReadableStream({
        pull(controller) {
            if (index >= items.length) controller.close();
            else controller.enqueue(items[index++] as number);
        },
        cancel,
    });
}

describe("toAsyncIterable", () => {
    it("reads an array, a set, a generator and a promise of one", async () => {
        async function* generate(): AsyncGenerator<number> {
            yield 1;
            yield 2;
        }

        for (const source of [
            [1, 2],
            new Set([1, 2]),
            generate(),
            Promise.resolve([1, 2]),
            createStream([1, 2]),
            Promise.resolve(createStream([1, 2])),
        ]) {
            await expect(
                collect(toAsyncIterable<number>(source)),
            ).resolves.toEqual([1, 2]);
        }
    });

    it("cancels a stream when the loop ends early", async () => {
        const cancel = vi.fn();
        const stream = createStream([1, 2, 3], cancel);
        for await (const item of toAsyncIterable(stream)) {
            expect(item).toBe(1);
            break;
        }

        expect(cancel).toHaveBeenCalledOnce();
        expect(stream.locked).toBe(false);
    });

    it("passes on the error of a stream", async () => {
        const stream = new ReadableStream<number>({
            pull: (controller) => controller.error(new Error("broken")),
        });

        await expect(collect(toAsyncIterable(stream))).rejects.toThrow(
            "broken",
        );
        expect(stream.locked).toBe(false);
    });

    it("closes an iterable when the loop ends early", async () => {
        let isClosed = false;
        async function* generate(): AsyncGenerator<number> {
            try {
                yield 1;
                yield 2;
            } finally {
                isClosed = true;
            }
        }
        for await (const _item of toAsyncIterable(generate())) break;

        expect(isClosed).toBe(true);
    });

    it("closes the source when a promise item rejects", async () => {
        let isClosed = false;
        function* generate(): Generator<Promise<number>> {
            try {
                yield Promise.reject(new Error("bad item"));
                yield Promise.resolve(2);
            } finally {
                isClosed = true;
            }
        }
        const read = toAsyncIterable<number | Promise<number>>(generate());

        await expect(collect(read)).rejects.toThrow("bad item");
        expect(isClosed).toBe(true);
        await expect(read.next()).resolves.toMatchObject({ done: true });
    });

    it("reads a string and an iterable of promises", async () => {
        await expect(collect(toAsyncIterable("abc"))).resolves.toEqual([
            "a",
            "b",
            "c",
        ]);
        const mixed = toAsyncIterable([Promise.resolve(1), 2]);
        expectTypeOf(mixed).toExtend<AsyncIterable<number>>();
        await expect(collect(mixed)).resolves.toEqual([1, 2]);
    });

    it("gives nothing after it has ended or was closed", async () => {
        const read = toAsyncIterable([1]);
        await collect(read);
        const closed = toAsyncIterable([1, 2]);
        await closed.next();
        await closed.return?.();
        await closed.return?.();

        await expect(read.next()).resolves.toEqual({
            done: true,
            value: undefined,
        });
        await expect(closed.next()).resolves.toEqual({
            done: true,
            value: undefined,
        });
    });

    it("throws the error of a promise that rejects before the loop starts", async () => {
        const items = toAsyncIterable<number>(
            Promise.reject<number[]>(new Error("down")),
        );
        await new Promise((resolve) => setTimeout(resolve, 5));

        await expect(items.next()).rejects.toThrow("down");
    });

    it("releases a stream that was read to its end", async () => {
        const stream = createStream([1, 2]);
        const items = toAsyncIterable(stream);

        await expect(collect(items)).resolves.toEqual([1, 2]);
        expect(stream.locked).toBe(false);
        await expect(items.next()).resolves.toEqual({
            done: true,
            value: undefined,
        });
    });

    it("throws the error of an item when closing the source fails too", async () => {
        const source: Iterable<Promise<number>> = {
            [Symbol.iterator]: () => ({
                next: () => ({
                    done: false,
                    value: Promise.reject(new Error("item")),
                }),
                return: () => {
                    throw new Error("close");
                },
            }),
        };

        await expect(toAsyncIterable(source).next()).rejects.toThrow("item");
    });

    it("ends quietly when the loop leaves a stream that has failed since", async () => {
        const stream = new ReadableStream<number>({
            start: (controller) => {
                controller.enqueue(1);
                setTimeout(() => controller.error(new Error("broken")), 1);
            },
        });
        const items: number[] = [];
        for await (const item of toAsyncIterable(stream)) {
            items.push(item);
            await new Promise((resolve) => setTimeout(resolve, 5));
            break;
        }

        expect(items).toEqual([1]);
        expect(stream.locked).toBe(false);
    });

    it("gives nothing after a stream has failed", async () => {
        const items = toAsyncIterable(
            new ReadableStream<number>({
                pull: () => Promise.reject(new Error("broken")),
            }),
        );
        await expect(items.next()).rejects.toThrow("broken");

        await expect(items.next()).resolves.toEqual({
            done: true,
            value: undefined,
        });
    });
});
