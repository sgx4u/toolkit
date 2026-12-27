import { describe, expect, it } from "vitest";
import { diffArrays } from "./diff-arrays.js";

describe("diffArrays", () => {
    it("returns the removed and the added items", () => {
        expect(diffArrays({ first: [1, 1, 2], second: [1, 3] })).toEqual({
            removed: [1, 2],
            added: [3],
        });
    });

    it("returns empty lists for equal arrays, in any order", () => {
        expect(diffArrays({ first: [1, 2, 2], second: [2, 1, 2] })).toEqual({
            removed: [],
            added: [],
        });
    });

    it("lets one match use up one item on each side", () => {
        expect(diffArrays({ first: [1], second: [1, 1] })).toEqual({
            removed: [],
            added: [1],
        });
        expect(diffArrays({ first: [1, 1], second: [1] })).toEqual({
            removed: [1],
            added: [],
        });
    });

    it("keeps the original order of both lists", () => {
        expect(diffArrays({ first: [5, 3, 4, 3], second: [9, 3, 8] })).toEqual({
            removed: [5, 4, 3],
            added: [9, 8],
        });
    });

    it("handles empty arrays", () => {
        expect(diffArrays({ first: [], second: [] })).toEqual({
            removed: [],
            added: [],
        });
        expect(diffArrays({ first: [1], second: [] })).toEqual({
            removed: [1],
            added: [],
        });
        expect(diffArrays({ first: [], second: [1] })).toEqual({
            removed: [],
            added: [1],
        });
    });

    it("treats NaN as equal to NaN and 0 as equal to -0 by default", () => {
        expect(diffArrays({ first: [NaN, 0], second: [-0, NaN] })).toEqual({
            removed: [],
            added: [],
        });
    });

    it("compares objects by identity by default", () => {
        const kept = { id: 1 };
        const result = diffArrays({
            first: [kept, { id: 2 }],
            second: [kept, { id: 2 }],
        });

        expect(result.removed).toEqual([{ id: 2 }]);
        expect(result.added).toEqual([{ id: 2 }]);
    });

    it("uses equals", () => {
        expect(
            diffArrays({
                first: ["a", "B", "a"],
                second: ["A", "c"],
                equals: ({ left, right }) =>
                    left.toLowerCase() === right.toLowerCase(),
            }),
        ).toEqual({ removed: ["B", "a"], added: ["c"] });
    });

    it("gives equals the item of first as left and the item of second as right", () => {
        expect(
            diffArrays({
                first: [1, 2, 3],
                second: [10, 30, 3],
                equals: ({ left, right }) => right === left * 10,
            }),
        ).toEqual({ removed: [2], added: [3] });
    });

    it("matches an item with the earliest unmatched equal item of second", () => {
        const first = [{ id: 1 }];
        const second = [
            { id: 1, tag: "x" },
            { id: 1, tag: "y" },
        ];
        const result = diffArrays({
            first,
            second,
            equals: ({ left, right }) => left.id === right.id,
        });

        expect(result.added).toEqual([{ id: 1, tag: "y" }]);
    });

    it("matches under the default equality with the earliest equal item of second", () => {
        const { added } = diffArrays({ first: [0], second: [-0, 0] });

        expect(added).toHaveLength(1);
        expect(Object.is(added[0], 0)).toBe(true);
    });

    it("does not mutate the inputs and returns new arrays", () => {
        const first = [1, 2];
        const second = [2, 3];
        const result = diffArrays({ first, second });

        expect(first).toEqual([1, 2]);
        expect(second).toEqual([2, 3]);
        expect(result.removed).not.toBe(first);
        expect(result.added).not.toBe(second);
    });

    it("stays fast for many distinct items with the default equality", () => {
        const first = Array.from({ length: 200_000 }, (_, index) => index);
        const second = Array.from(
            { length: 200_000 },
            (_, index) => index + 100_000,
        );

        const { added, removed } = diffArrays({ first, second });

        expect(added).toHaveLength(100_000);
        expect(removed).toHaveLength(100_000);
    });
});
