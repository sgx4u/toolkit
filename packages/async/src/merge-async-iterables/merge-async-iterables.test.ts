import { describe, expect, expectTypeOf, it, vi } from "vitest";
import { mergeAsyncIterables } from "./merge-async-iterables.js";
import { sleep } from "../sleep/sleep.js";

/** Yields `name` with a number every `interval` ms, and records the close. */
async function* tick(
    name: string,
    count: number,
    interval: number,
    closed: string[] = [],
): AsyncGenerator<string> {
    try {
        for (let index = 1; index <= count; index += 1) {
            await sleep(interval);
            yield `${name}${index}`;
        }
    } finally {
        closed.push(name);
    }
}

describe("mergeAsyncIterables", () => {
    it("gives every item, with each source in order", async () => {
        const items: string[] = [];
        for await (const item of mergeAsyncIterables([
            tick("a", 5, 3),
            tick("b", 5, 1),
            ["c1", "c2"],
        ])) {
            items.push(item);
        }

        expect(items).toHaveLength(12);
        for (const name of ["a", "b", "c"]) {
            const own = items.filter((item) => item.startsWith(name));
            expect(own).toEqual([...own].sort());
        }
        expect(items.indexOf("c1")).toBeLessThan(items.indexOf("a1"));
        expect(items.indexOf("b2")).toBeLessThan(items.indexOf("a5"));
    });

    it("gives each ready source its turn", async () => {
        const items: number[] = [];
        for await (const item of mergeAsyncIterables([
            [1, 1, 1],
            [2, 2, 2],
        ])) {
            items.push(item);
        }

        expect(items).toEqual([1, 2, 1, 2, 1, 2]);
    });

    it("closes every source on an early exit, without waiting for a silent one", async () => {
        const closed: string[] = [];
        async function* silent(): AsyncGenerator<string> {
            await new Promise(() => undefined);
            yield "never";
        }
        for await (const _item of mergeAsyncIterables([
            silent(),
            tick("a", 3, 1, closed),
        ])) {
            break;
        }
        await sleep(5);

        expect(closed).toEqual(["a"]);
    });

    it("rejects with the first failure and closes the others", async () => {
        const closed: string[] = [];
        async function* broken(): AsyncGenerator<string> {
            yield "x";
            throw new Error("broken");
        }
        const read = async (): Promise<void> => {
            for await (const _item of mergeAsyncIterables([
                broken(),
                tick("a", 100, 1, closed),
            ])) {
                // Reads until the failure.
            }
        };

        await expect(read()).rejects.toThrow("broken");
        await sleep(5);
        expect(closed).toEqual(["a"]);
    });

    it("gives nothing for no sources", async () => {
        const items: unknown[] = [];
        for await (const item of mergeAsyncIterables([])) items.push(item);

        expect(items).toEqual([]);
    });

    it("adds nothing to a quiet source while another one is busy", async () => {
        const then = vi.fn();
        const quiet: AsyncIterable<number> = {
            [Symbol.asyncIterator]: () => ({
                next: () => {
                    const read = new Promise<never>(() => undefined);
                    const add = read.then.bind(read);
                    read.then = ((...handlers: Parameters<typeof add>) => {
                        then();
                        return add(...handlers);
                    }) as typeof read.then;

                    return read;
                },
            }),
        };
        let count = 0;
        for await (const _item of mergeAsyncIterables([
            quiet,
            Array.from({ length: 1000 }, (_, index) => index),
        ])) {
            count += 1;
            if (count === 1000) break;
        }

        expect(then.mock.calls.length).toBeLessThan(5);
    });

    it("cancels a stream that is being read when another source fails", async () => {
        const cancel = vi.fn();
        async function* fail(): AsyncGenerator<number> {
            yield 1;
            await sleep(1);
            throw new Error("down");
        }

        await expect(async () => {
            for await (const _item of mergeAsyncIterables([
                new ReadableStream<number>({ cancel }),
                fail(),
            ])) {
                // Only the end matters here.
            }
        }).rejects.toThrow("down");
        expect(cancel).toHaveBeenCalledTimes(1);
    });

    it("types an item as one of the items of the sources", () => {
        const merged = mergeAsyncIterables([[1, 2], ["a"], tick("b", 1, 1)]);

        expectTypeOf(merged).toEqualTypeOf<
            AsyncGenerator<number | string, void, undefined>
        >();
    });

    it("does not let a waiting promise hold up another source", async () => {
        const never = new Promise<string>(() => {});
        const merged = mergeAsyncIterables([[never], [Promise.resolve("a")]]);

        await expect(merged.next()).resolves.toEqual({
            done: false,
            value: "a",
        });
        await merged.return();
    });

    it("closes a source whose promise rejects", async () => {
        let isClosed = false;
        function* source(): Generator<Promise<number>> {
            try {
                yield Promise.reject(new Error("down"));
            } finally {
                isClosed = true;
            }
        }

        await expect(mergeAsyncIterables([source()]).next()).rejects.toThrow(
            "down",
        );
        expect(isClosed).toBe(true);
    });

    it("waits for the sources that are not reading to close", async () => {
        let isClosed = false;
        async function* rows(): AsyncGenerator<number> {
            try {
                yield 1;
                yield 2;
            } finally {
                await new Promise((resolve) => setTimeout(resolve, 0));
                isClosed = true;
            }
        }

        for await (const _item of mergeAsyncIterables([rows()])) {
            // Lets the item read ahead arrive.
            await new Promise((resolve) => setTimeout(resolve, 0));
            break;
        }

        expect(isClosed).toBe(true);
    });
});
