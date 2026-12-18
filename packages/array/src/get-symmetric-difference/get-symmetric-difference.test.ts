import { describe, expect, it } from "vitest";
import { getSymmetricDifference } from "./get-symmetric-difference.js";

describe("getSymmetricDifference", () => {
    it("keeps the items found in only one of two arrays", () => {
        expect(
            getSymmetricDifference([
                [1, 2, 3],
                [2, 3, 4],
            ]),
        ).toEqual([1, 4]);
    });

    it("accepts the arguments object", () => {
        expect(getSymmetricDifference({ arrays: [[1], [2]] })).toEqual([1, 2]);
    });

    it("keeps the items found in an odd number of arrays", () => {
        expect(getSymmetricDifference([[1, 2, 3], [1, 2], [1]])).toEqual([
            1, 3,
        ]);
        expect(getSymmetricDifference([[1], [1], [1]])).toEqual([1]);
        expect(getSymmetricDifference([[1], [1]])).toEqual([]);
    });

    it("counts each array once", () => {
        expect(
            getSymmetricDifference([
                [1, 1, 1],
                [1, 2, 2],
            ]),
        ).toEqual([2]);
    });

    it("keeps the first-seen order across the arrays", () => {
        expect(getSymmetricDifference([[5, 3], [4, 3], [1]])).toEqual([
            5, 4, 1,
        ]);
    });

    it("returns the unique items of one array", () => {
        expect(getSymmetricDifference([[1, 1, 2]])).toEqual([1, 2]);
    });

    it("returns [] for no arrays and for empty arrays", () => {
        expect(getSymmetricDifference([])).toEqual([]);
        expect(getSymmetricDifference([[], []])).toEqual([]);
    });

    it("types items of different item types as a union", () => {
        const result: (number | string)[] = getSymmetricDifference([
            [1],
            ["a"],
        ]);
        expect(result).toEqual([1, "a"]);
    });

    it("uses a property key in by and keeps the first item with the key", () => {
        const first = { id: 1, name: "a" };
        const result = getSymmetricDifference({
            arrays: [
                [first, { id: 2 }],
                [{ id: 2 }, { id: 3 }],
            ],
            by: "id",
        });

        expect(result).toEqual([first, { id: 3 }]);
        expect(result[0]).toBe(first);
    });

    it("uses a function in by", () => {
        expect(
            getSymmetricDifference({
                arrays: [
                    [1, 2],
                    [3, 4, 6],
                ],
                by: (item) => item % 3,
            }),
        ).toEqual([2, 3]);
    });

    it("uses equals when by is omitted", () => {
        expect(
            getSymmetricDifference({
                arrays: [
                    ["a", "A", "b"],
                    ["B", "c"],
                ],
                equals: ({ left, right }) =>
                    left.toLowerCase() === right.toLowerCase(),
            }),
        ).toEqual(["a", "c"]);
    });

    it("lets by win when both by and equals are given", () => {
        expect(
            getSymmetricDifference({
                arrays: [[{ id: 1 }], [{ id: 1 }]],
                by: "id",
                equals: () => false,
            }),
        ).toEqual([]);
    });

    it("gives equals the earlier item as left", () => {
        // Only an earlier item that is one tenth of a later one matches.
        expect(
            getSymmetricDifference({
                arrays: [[1, 2], [10]],
                equals: ({ left, right }) => right === left * 10,
            }),
        ).toEqual([2]);
    });

    it("does not mutate the inputs", () => {
        const first = [1, 2];
        const second = [2, 3];
        const result = getSymmetricDifference([first, second]);

        expect(first).toEqual([1, 2]);
        expect(second).toEqual([2, 3]);
        expect(result).not.toBe(first);
    });

    it("stays fast for many distinct items with the default equality", () => {
        const first = Array.from({ length: 200_000 }, (_, index) => index);
        const second = Array.from(
            { length: 200_000 },
            (_, index) => index + 100_000,
        );

        expect(
            getSymmetricDifference({ arrays: [first, second] }),
        ).toHaveLength(200_000);
    });
});
