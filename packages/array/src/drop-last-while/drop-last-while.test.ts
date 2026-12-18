import { describe, expect, it, vi } from "vitest";
import { dropLastWhile } from "./drop-last-while.js";

describe("dropLastWhile", () => {
    it("drops the trailing run and returns the rest in order", () => {
        expect(
            dropLastWhile({
                array: [1, 2, 3, 4],
                predicate: (item) => item > 2,
            }),
        ).toEqual([1, 2]);
    });

    it("keeps earlier matches that are not in the trailing run", () => {
        expect(
            dropLastWhile({
                array: [5, 1, 5, 5],
                predicate: (item) => item > 2,
            }),
        ).toEqual([5, 1]);
    });

    it("walks from the end and stops at the first failure", () => {
        const predicate = vi.fn((item: number) => item > 2);

        dropLastWhile({ array: [9, 9, 1, 5, 6], predicate });

        expect(predicate.mock.calls.map(([item]) => item)).toEqual([6, 5, 1]);
    });

    it("passes the item, the index and the array to the predicate", () => {
        const array = ["a", "b"];
        const calls: unknown[] = [];

        dropLastWhile({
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

    it("returns an empty array when every item satisfies the predicate", () => {
        expect(dropLastWhile({ array: [1, 2], predicate: () => true })).toEqual(
            [],
        );
    });

    it("returns every item when the last item fails", () => {
        expect(
            dropLastWhile({ array: [1, 2], predicate: () => false }),
        ).toEqual([1, 2]);
    });

    it("returns an empty array for an empty array", () => {
        expect(dropLastWhile({ array: [], predicate: () => true })).toEqual([]);
    });

    it("counts a truthy result", () => {
        expect(
            dropLastWhile({
                array: [0, 1, 2],
                predicate: (item: number) => item as never,
            }),
        ).toEqual([0]);
    });

    it("does not mutate the input and returns a new array", () => {
        const array = [1, 2, 3];
        const result = dropLastWhile({ array, predicate: () => false });

        expect(array).toEqual([1, 2, 3]);
        expect(result).not.toBe(array);
    });
});
