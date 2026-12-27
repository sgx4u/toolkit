import { describe, expect, it, vi } from "vitest";
import { takeWhile } from "./take-while.js";

describe("takeWhile", () => {
    it("returns the leading run that satisfies the predicate", () => {
        expect(
            takeWhile({ array: [1, 2, 3, 1], predicate: (item) => item < 3 }),
        ).toEqual([1, 2]);
    });

    it("stops at the first failure and does not call the predicate again", () => {
        const predicate = vi.fn((item: number) => item < 3);

        takeWhile({ array: [1, 5, 2], predicate });

        expect(predicate).toHaveBeenCalledTimes(2);
    });

    it("passes the item, the index and the array to the predicate", () => {
        const array = ["a", "b"];
        const calls: unknown[] = [];

        takeWhile({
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

    it("returns every item when all satisfy the predicate", () => {
        expect(takeWhile({ array: [1, 2], predicate: () => true })).toEqual([
            1, 2,
        ]);
    });

    it("returns an empty array when the first item fails", () => {
        expect(takeWhile({ array: [1, 2], predicate: () => false })).toEqual(
            [],
        );
    });

    it("returns an empty array for an empty array", () => {
        expect(takeWhile({ array: [], predicate: () => true })).toEqual([]);
    });

    it("counts a truthy result", () => {
        expect(
            takeWhile({
                array: [1, 2, 0, 3],
                predicate: (item) => item as never,
            }),
        ).toEqual([1, 2]);
    });

    it("does not mutate the input and returns a new array", () => {
        const array = [1, 2, 3];
        const result = takeWhile({ array, predicate: () => true });

        expect(array).toEqual([1, 2, 3]);
        expect(result).not.toBe(array);
    });
});
