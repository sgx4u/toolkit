import { describe, expect, expectTypeOf, it, vi } from "vitest";
import { memoize } from "./memoize.js";

describe("memoize", () => {
    it("runs once for each argument", () => {
        const run = vi.fn((value: number) => value * value);
        const square = memoize(run);

        expect([square(3), square(3), square(4)]).toEqual([9, 9, 16]);
        expect(run).toHaveBeenCalledTimes(2);
        expect([...square.cache]).toEqual([
            [3, 9],
            [4, 16],
        ]);
    });

    it("passes only the key on without getKey", () => {
        const run = vi.fn((value: number) => value);
        const list = [5, 5].map(memoize(run));

        expect(list).toEqual([5, 5]);
        expect(run.mock.calls).toEqual([[5]]);
    });

    it("keeps one result of a function without arguments", () => {
        let count = 0;
        const next = memoize(() => ++count);

        expect([next(), next()]).toEqual([1, 1]);
    });

    it("gets the key from all arguments with getKey", () => {
        const add = memoize({
            run: (first: number, second: number) => first + second,
            getKey: (first, second) => `${first},${second}`,
        });

        expect([add(1, 2), add(1, 3)]).toEqual([3, 4]);
        expect(add.cache.get("1,3")).toBe(4);
    });

    it("passes this to run and getKey", () => {
        const getTotal = memoize({
            run: function (this: { id: number }, factor: number) {
                return this.id * factor;
            },
            getKey: function (this: { id: number }, factor: number) {
                return `${this.id}:${factor}`;
            },
        });

        expect(getTotal.call({ id: 1 }, 10)).toBe(10);
        expect(getTotal.call({ id: 2 }, 10)).toBe(20);
    });

    it("throws for two parameters without getKey", () => {
        const add = (first: number, second: number): number => first + second;

        // @ts-expect-error -- two arguments need a getKey
        expect(() => memoize(add)).toThrow(
            "memoize: run.length must be at most 1 without getKey, received 2",
        );
    });

    it("runs again after clear or a delete from cache", () => {
        const run = vi.fn((value: string) => value);
        const read = memoize(run);
        read("a");
        read.cache.delete("a");
        read("a");
        read.clear();
        read("a");

        expect(run).toHaveBeenCalledTimes(3);
    });

    it("does not keep a throw", () => {
        const run = vi.fn((value: number) => {
            throw new Error(`no ${value}`);
        });
        const load = memoize(run);

        expect(() => load(1)).toThrow("no 1");
        expect(() => load(1)).toThrow("no 1");
        expect(run).toHaveBeenCalledTimes(2);
    });

    it("shares a pending promise and drops a rejected one", async () => {
        let count = 0;
        const load = memoize(async (id: number) => {
            count += 1;
            if (count === 1) throw new Error("down");

            return id;
        });
        const first = load(7);

        expect(load(7)).toBe(first);
        await expect(first).rejects.toThrow("down");
        expect(load.cache.size).toBe(0);
        await expect(load(7)).resolves.toBe(7);
        expect(load.cache.size).toBe(1);
    });

    it("keeps a newer result when an older promise rejects late", async () => {
        let count = 0;
        const load = memoize(async (id: number) => {
            count += 1;
            if (count === 1) throw new Error("old");

            return id;
        });
        const old = load(1);
        load.clear();
        const newer = load(1);
        await expect(old).rejects.toThrow("old");

        expect(load(1)).toBe(newer);
    });

    it("keeps the type of run", () => {
        const identity = memoize(<Value>(value: Value) => value);
        expectTypeOf(identity(1)).toEqualTypeOf<number>();
        expectTypeOf(identity("a")).toEqualTypeOf<string>();

        const pair = memoize({
            run: <Value>(first: Value, second: Value) => [first, second],
            getKey: (first, second) => `${String(first)},${String(second)}`,
        });
        expectTypeOf(pair(1, 2)).toEqualTypeOf<number[]>();

        const square = memoize((value: number) => value * value);
        expectTypeOf(square.cache).toEqualTypeOf<Map<number, number>>();
        expectTypeOf(memoize(() => "a").cache).toEqualTypeOf<
            Map<undefined, string>
        >();
    });

    it("ignores every argument after the first without getKey", () => {
        const run = vi.fn((value: number = 0) => value * 2);
        const double = memoize(run);

        expect([1, Number.NaN, 1].map(double)).toEqual([2, Number.NaN, 2]);
        expect(Array.from([3, 3], double)).toEqual([6, 6]);
        expect(run.mock.calls).toEqual([[1], [Number.NaN], [3]]);
    });

    it("keeps a thenable that is not a Promise", () => {
        const then = vi.fn();
        const run = vi.fn((id: number) => ({ id, then }));
        const load = memoize(run);

        expect(load(1)).toBe(load(1));
        expect(run).toHaveBeenCalledOnce();
        expect(then).not.toHaveBeenCalled();
    });
});
