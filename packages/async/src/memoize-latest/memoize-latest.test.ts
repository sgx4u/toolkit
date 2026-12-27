import { describe, expect, expectTypeOf, it, vi } from "vitest";
import { memoizeLatest } from "./memoize-latest.js";

describe("memoizeLatest", () => {
    it("gives the same result for the same arguments", () => {
        const run = vi.fn((list: number[], minimum: number) =>
            list.filter((item) => item >= minimum),
        );
        const filter = memoizeLatest(run);
        const list = [1, 2, 3];

        expect(filter(list, 2)).toBe(filter(list, 2));
        expect(run).toHaveBeenCalledOnce();
    });

    it("keeps the last call only", () => {
        const run = vi.fn((value: number) => value);
        const read = memoizeLatest(run);
        read(1);
        read(2);
        read(1);

        expect(run).toHaveBeenCalledTimes(3);
    });

    it("counts the arguments", () => {
        const run = vi.fn((...values: unknown[]) => values.length);
        const count = memoizeLatest(run);

        expect([count(1), count(1, undefined), count()]).toEqual([1, 2, 0]);
    });

    it("takes NaN as the same and 0 and -0 as two", () => {
        const run = vi.fn((value: number) => value);
        const read = memoizeLatest(run);
        read(Number.NaN);
        read(Number.NaN);
        read(0);
        read(-0);

        expect(run).toHaveBeenCalledTimes(3);
    });

    it("compares with isEqual", () => {
        const run = vi.fn((filter: { id: number }) => filter.id);
        const read = memoizeLatest({
            run,
            isEqual: (previous, next) =>
                JSON.stringify(previous) === JSON.stringify(next),
        });
        read({ id: 1 });
        read({ id: 1 });

        expect(run).toHaveBeenCalledOnce();
    });

    it("runs again for another this", () => {
        const getName = memoizeLatest(function (this: { name: string }) {
            return this.name;
        });

        expect(getName.call({ name: "a" })).toBe("a");
        expect(getName.call({ name: "b" })).toBe("b");
    });

    it("does not keep a throw or a rejection", async () => {
        let count = 0;
        const fail = memoizeLatest((value: number) => {
            count += 1;
            if (count === 1) throw new Error("first");

            return value;
        });
        expect(() => fail(1)).toThrow("first");
        expect(fail(1)).toBe(1);

        const load = memoizeLatest(async (value: number) => {
            throw new Error(`no ${value}`);
        });
        const first = load(1);
        expect(load(1)).toBe(first);
        await expect(first).rejects.toThrow("no 1");
        const second = load(1);
        expect(second).not.toBe(first);
        await expect(second).rejects.toThrow("no 1");
    });

    it("keeps a newer result when an older promise rejects late", async () => {
        let count = 0;
        const load = memoizeLatest(async (id: number) => {
            count += 1;
            if (count === 1) throw new Error("old");

            return id;
        });
        const old = load(1);
        void load(2);
        const newer = load(1);
        await expect(old).rejects.toThrow("old");

        expect(load(1)).toBe(newer);
    });

    it("keeps the type of run and takes a typed isEqual", () => {
        const identity = memoizeLatest(<Value>(value: Value) => value);
        expectTypeOf(identity(1)).toEqualTypeOf<number>();
        expectTypeOf(identity("a")).toEqualTypeOf<string>();

        const getSize = memoizeLatest({
            run: (list: number[]) => list.length,
            isEqual: (previous: number[], next: number[]) =>
                previous.join() === next.join(),
        });
        expectTypeOf(getSize).toEqualTypeOf<(list: number[]) => number>();
        expect([getSize([1]), getSize([1])]).toEqual([1, 1]);
    });

    it("keeps a thenable that is not a Promise", () => {
        const then = vi.fn();
        const run = vi.fn((id: number) => ({ id, then }));
        const load = memoizeLatest(run);

        expect(load(1)).toBe(load(1));
        expect(run).toHaveBeenCalledOnce();
        expect(then).not.toHaveBeenCalled();
    });
});
