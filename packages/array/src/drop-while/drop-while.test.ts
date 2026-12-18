import { describe, expect, it, vi } from "vitest";
import { dropWhile } from "./drop-while.js";

describe("dropWhile", () => {
    it("drops the leading run and returns the rest", () => {
        expect(
            dropWhile({ array: [1, 2, 3, 1], predicate: (item) => item < 3 }),
        ).toEqual([3, 1]);
    });

    it("stops at the first failure and does not call the predicate again", () => {
        const predicate = vi.fn((item: number) => item < 3);

        dropWhile({ array: [1, 5, 2], predicate });

        expect(predicate).toHaveBeenCalledTimes(2);
    });

    it("passes the item, the index and the array to the predicate", () => {
        const array = ["a", "b"];
        const calls: unknown[] = [];

        dropWhile({
            array,
            predicate: (item, index, source) => {
                calls.push([item, index, source === array]);
                return true;
            },
        });

        expect(calls).toEqual([
            ["a", 0, true],
            ["b", 1, true],
        ]);
    });

    it("returns an empty array when every item satisfies the predicate", () => {
        expect(dropWhile({ array: [1, 2], predicate: () => true })).toEqual([]);
    });

    it("returns every item when the first item fails", () => {
        expect(dropWhile({ array: [1, 2], predicate: () => false })).toEqual([
            1, 2,
        ]);
    });

    it("returns an empty array for an empty array", () => {
        expect(dropWhile({ array: [], predicate: () => true })).toEqual([]);
    });

    it("counts a truthy result", () => {
        expect(
            dropWhile({
                array: [1, 2, 0, 3],
                predicate: (item: number) => item as never,
            }),
        ).toEqual([0, 3]);
    });

    it("does not mutate the input and returns a new array", () => {
        const array = [1, 2, 3];
        const result = dropWhile({ array, predicate: () => false });

        expect(array).toEqual([1, 2, 3]);
        expect(result).not.toBe(array);
    });
});
