import { describe, expect, it } from "vitest";
import { getUnion } from "./get-union.js";

describe("getUnion", () => {
    it("keeps the first-seen item of every array", () => {
        expect(
            getUnion([
                [1, 2],
                [2, 3],
                [3, 1, 4],
            ]),
        ).toEqual([1, 2, 3, 4]);
    });

    it("accepts the arguments object", () => {
        expect(getUnion({ arrays: [[1], [1, 2]] })).toEqual([1, 2]);
    });

    it("removes duplicates inside one array", () => {
        expect(getUnion([[1, 1, 2, 2]])).toEqual([1, 2]);
    });

    it("types a union of different item types", () => {
        const result: (number | string)[] = getUnion([[1], ["a"]]);
        expect(result).toEqual([1, "a"]);
    });

    it("returns [] for no arrays or only empty arrays", () => {
        expect(getUnion([])).toEqual([]);
        expect(getUnion([[], []])).toEqual([]);
    });

    it("uses a property key in by and keeps the first item", () => {
        const first = { id: 1, name: "a" };
        const second = { id: 1, name: "b" };
        const third = { id: 2, name: "c" };
        const result = getUnion({
            arrays: [[first], [second, third]],
            by: "id",
        });

        expect(result).toEqual([first, third]);
        expect(result[0]).toBe(first);
    });

    it("uses a function in by", () => {
        expect(
            getUnion({
                arrays: [
                    [1, 2],
                    [3, 4],
                ],
                by: (item) => item % 2,
            }),
        ).toEqual([1, 2]);
    });

    it("passes the index and the source array to by", () => {
        const calls: [number, number, readonly number[]][] = [];
        const first = [5, 6];
        const second = [7];
        getUnion({
            arrays: [first, second],
            by: (item, index, array) => {
                calls.push([item, index, array]);
                return item;
            },
        });

        expect(calls).toEqual([
            [5, 0, first],
            [6, 1, first],
            [7, 0, second],
        ]);
    });

    it("uses equals when by is omitted", () => {
        expect(
            getUnion({
                arrays: [
                    ["a", "b"],
                    ["A", "c"],
                ],
                equals: ({ left, right }) =>
                    left.toLowerCase() === right.toLowerCase(),
            }),
        ).toEqual(["a", "b", "c"]);
    });

    it("lets by win when both by and equals are given", () => {
        expect(
            getUnion({
                arrays: [[{ id: 1 }], [{ id: 1 }, { id: 2 }]],
                by: "id",
                equals: () => false,
            }),
        ).toEqual([{ id: 1 }, { id: 2 }]);
    });

    it("gives equals the earlier item as left", () => {
        const calls: [number, number][] = [];
        getUnion({
            arrays: [[1, 2], [3]],
            equals: ({ left, right }) => {
                calls.push([left, right]);
                return left === right;
            },
        });

        expect(calls).toEqual([
            [1, 2],
            [1, 3],
            [2, 3],
        ]);
    });

    it("does not mutate the inputs and returns a new array", () => {
        const first = [1, 2];
        const second = [2, 3];
        const result = getUnion([first, second]);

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

        expect(getUnion({ arrays: [first, second] })).toHaveLength(300_000);
    });
});
