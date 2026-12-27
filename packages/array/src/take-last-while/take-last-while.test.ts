import { describe, expect, it, vi } from "vitest";
import { takeLastWhile } from "./take-last-while.js";

describe("takeLastWhile", () => {
    it("returns the trailing run in its original order", () => {
        expect(
            takeLastWhile({
                array: [1, 2, 3, 4],
                predicate: (item) => item > 2,
            }),
        ).toEqual([3, 4]);
    });

    it("only takes the run at the end, not earlier matches", () => {
        expect(
            takeLastWhile({
                array: [5, 1, 5, 5],
                predicate: (item) => item > 2,
            }),
        ).toEqual([5, 5]);
    });

    it("walks from the end and stops at the first failure", () => {
        const predicate = vi.fn((item: number) => item > 2);

        takeLastWhile({ array: [9, 9, 1, 5, 6], predicate });

        expect(predicate.mock.calls.map(([item]) => item)).toEqual([6, 5, 1]);
    });

    it("passes the item, the index and the array to the predicate", () => {
        const array = ["a", "b"];
        const calls: unknown[] = [];

        takeLastWhile({
            array,
            predicate: (item, index, source) => {
                calls.push([item, index, source === array]);
                return true;
            },
        });

        expect(calls).toEqual([
            ["b", 1, true],
            ["a", 0, true],
        ]);
    });

    it("returns every item when all satisfy the predicate", () => {
        expect(takeLastWhile({ array: [1, 2], predicate: () => true })).toEqual(
            [1, 2],
        );
    });

    it("returns an empty array when the last item fails", () => {
        expect(
            takeLastWhile({ array: [1, 2], predicate: () => false }),
        ).toEqual([]);
    });

    it("returns an empty array for an empty array", () => {
        expect(takeLastWhile({ array: [], predicate: () => true })).toEqual([]);
    });

    it("counts a truthy result", () => {
        expect(
            takeLastWhile({
                array: [0, 1, 2],
                predicate: (item: number) => item as never,
            }),
        ).toEqual([1, 2]);
    });

    it("does not mutate the input and returns a new array", () => {
        const array = [1, 2, 3];
        const result = takeLastWhile({ array, predicate: () => true });

        expect(array).toEqual([1, 2, 3]);
        expect(result).not.toBe(array);
    });
});
