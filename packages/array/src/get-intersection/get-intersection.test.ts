import { describe, expect, it } from "vitest";
import { getIntersection } from "./get-intersection.js";

describe("getIntersection", () => {
    it("keeps the items every array has, in first-array order", () => {
        expect(
            getIntersection([
                [3, 1, 2, 4],
                [2, 3, 5],
                [3, 2],
            ]),
        ).toEqual([3, 2]);
    });

    it("accepts the arguments object", () => {
        expect(getIntersection({ arrays: [[1, 2], [2]] })).toEqual([2]);
    });

    it("removes duplicates from the result", () => {
        expect(
            getIntersection([
                [1, 2, 2, 1],
                [2, 1, 1],
            ]),
        ).toEqual([1, 2]);
    });

    it("returns the unique items of a single array", () => {
        expect(getIntersection([[1, 1, 2]])).toEqual([1, 2]);
    });

    it("returns [] for no arrays", () => {
        expect(getIntersection([])).toEqual([]);
    });

    it("returns [] when any array is empty", () => {
        expect(getIntersection([[1, 2], []])).toEqual([]);
        expect(getIntersection([[], [1, 2]])).toEqual([]);
    });

    it("returns [] when nothing is shared", () => {
        expect(getIntersection([[1], [2]])).toEqual([]);
    });

    it("types items of different item types as a union", () => {
        const result: (number | string)[] = getIntersection([
            [1, "a"],
            ["a", 2],
        ]);
        expect(result).toEqual(["a"]);
    });

    it("uses a property key in by and keeps the item of the first array", () => {
        const first = { id: 1, name: "a" };
        const result = getIntersection({
            arrays: [[first, { id: 2 }], [{ id: 1, name: "b" }]],
            by: "id",
        });

        expect(result).toHaveLength(1);
        expect(result[0]).toBe(first);
    });

    it("uses a function in by", () => {
        expect(
            getIntersection({
                arrays: [
                    [1, 2, 3],
                    [5, 6],
                ],
                by: (item) => item % 2,
            }),
        ).toEqual([1, 2]);
    });

    it("uses equals when by is omitted", () => {
        expect(
            getIntersection({
                arrays: [
                    ["a", "b", "A"],
                    ["B", "c"],
                ],
                equals: ({ left, right }) =>
                    left.toLowerCase() === right.toLowerCase(),
            }),
        ).toEqual(["b"]);
    });

    it("lets by win when both by and equals are given", () => {
        expect(
            getIntersection({
                arrays: [[{ id: 1 }], [{ id: 1 }]],
                by: "id",
                equals: () => false,
            }),
        ).toEqual([{ id: 1 }]);
    });

    it("gives equals the item of the first array as left", () => {
        expect(
            getIntersection({
                arrays: [
                    [1, 2, 3],
                    [10, 20],
                ],
                equals: ({ left, right }) => right === left * 10,
            }),
        ).toEqual([1, 2]);
    });

    it("does not mutate the inputs", () => {
        const first = [1, 2];
        const second = [2];
        getIntersection([first, second]);

        expect(first).toEqual([1, 2]);
        expect(second).toEqual([2]);
    });

    it("stays fast for many distinct items with the default equality", () => {
        const first = Array.from({ length: 200_000 }, (_, index) => index);
        const second = Array.from(
            { length: 200_000 },
            (_, index) => index + 100_000,
        );

        expect(getIntersection({ arrays: [first, second] })).toHaveLength(
            100_000,
        );
    });
});
