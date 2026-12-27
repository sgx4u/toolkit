import { describe, expect, it } from "vitest";
import { getDifference } from "./get-difference.js";

describe("getDifference", () => {
    it("keeps the items that no other array has", () => {
        expect(
            getDifference({ array: [1, 2, 3, 4], others: [[2], [4, 5]] }),
        ).toEqual([1, 3]);
    });

    it("removes duplicates and keeps the first-seen order", () => {
        expect(
            getDifference({ array: [3, 1, 3, 2, 1], others: [[2]] }),
        ).toEqual([3, 1]);
    });

    it("returns the unique items when others is empty", () => {
        expect(getDifference({ array: [1, 1, 2], others: [] })).toEqual([1, 2]);
        expect(getDifference({ array: [1, 1, 2], others: [[]] })).toEqual([
            1, 2,
        ]);
    });

    it("returns [] for an empty array", () => {
        expect(getDifference({ array: [], others: [[1]] })).toEqual([]);
    });

    it("returns [] when the others cover every item", () => {
        expect(getDifference({ array: [1, 2], others: [[2], [1]] })).toEqual(
            [],
        );
    });

    it("uses a property key in by and keeps the original item", () => {
        const kept = { id: 1 };
        const result = getDifference({
            array: [kept, { id: 2 }, { id: 1 }],
            others: [[{ id: 2 }]],
            by: "id",
        });

        expect(result).toHaveLength(1);
        expect(result[0]).toBe(kept);
    });

    it("uses a function in by", () => {
        expect(
            getDifference({
                array: [1, 2, 3, 4],
                others: [[5]],
                by: (item) => item % 2,
            }),
        ).toEqual([2]);
    });

    it("passes the index and the source array to by", () => {
        const array = [1, 2];
        const other = [3];
        const calls: [number, number, readonly number[]][] = [];
        getDifference({
            array,
            others: [other],
            by: (item, index, source) => {
                calls.push([item, index, source]);
                return item;
            },
        });

        expect(calls).toContainEqual([3, 0, other]);
        expect(calls).toContainEqual([2, 1, array]);
    });

    it("uses equals when by is omitted", () => {
        expect(
            getDifference({
                array: ["a", "B", "c"],
                others: [["b"]],
                equals: ({ left, right }) =>
                    left.toLowerCase() === right.toLowerCase(),
            }),
        ).toEqual(["a", "c"]);
    });

    it("lets by win when both by and equals are given", () => {
        expect(
            getDifference({
                array: [{ id: 1 }, { id: 2 }],
                others: [[{ id: 1 }]],
                by: "id",
                equals: () => false,
            }),
        ).toEqual([{ id: 2 }]);
    });

    it("gives equals the item of array as left and the other item as right", () => {
        expect(
            getDifference({
                array: [1, 2, 3],
                others: [[10]],
                equals: ({ left, right }) => right === left * 10,
            }),
        ).toEqual([2, 3]);
    });

    it("does not mutate the inputs", () => {
        const array = [1, 2];
        const other = [2];
        const result = getDifference({ array, others: [other] });

        expect(array).toEqual([1, 2]);
        expect(other).toEqual([2]);
        expect(result).not.toBe(array);
    });

    it("stays fast for many distinct items with the default equality", () => {
        const first = Array.from({ length: 200_000 }, (_, index) => index);
        const second = Array.from(
            { length: 200_000 },
            (_, index) => index + 100_000,
        );

        const result = getDifference({ array: first, others: [second] });

        expect(result).toHaveLength(100_000);
        expect(result[0]).toBe(0);
    });
});
