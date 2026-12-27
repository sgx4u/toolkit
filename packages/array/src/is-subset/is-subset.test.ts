import { describe, expect, it } from "vitest";
import { isSubset } from "./is-subset.js";

describe("isSubset", () => {
    it("is true when every item appears in of", () => {
        expect(isSubset({ array: [1, 2], of: [3, 2, 1] })).toBe(true);
    });

    it("is false when one item is missing from of", () => {
        expect(isSubset({ array: [1, 4], of: [1, 2, 3] })).toBe(false);
    });

    it("is true for the same items and for an empty array", () => {
        expect(isSubset({ array: [1, 2], of: [1, 2] })).toBe(true);
        expect(isSubset({ array: [], of: [1] })).toBe(true);
        expect(isSubset({ array: [], of: [] })).toBe(true);
    });

    it("is false for a non-empty array and an empty of", () => {
        expect(isSubset({ array: [1], of: [] })).toBe(false);
    });

    it("ignores repeats", () => {
        expect(isSubset({ array: [1, 1], of: [1] })).toBe(true);
        expect(isSubset({ array: [1], of: [1, 1] })).toBe(true);
    });

    it("treats NaN as equal to NaN and 0 as equal to -0 by default", () => {
        expect(isSubset({ array: [NaN, 0], of: [-0, NaN] })).toBe(true);
    });

    it("uses equals", () => {
        expect(
            isSubset({
                array: ["a"],
                of: ["A"],
                equals: ({ left, right }) =>
                    left.toLowerCase() === right.toLowerCase(),
            }),
        ).toBe(true);
    });

    it("gives equals the item of array as left and the item of of as right", () => {
        const equals = ({ left, right }: { left: number; right: number }) =>
            right === left * 10;

        expect(isSubset({ array: [1], of: [10], equals })).toBe(true);
        expect(isSubset({ array: [10], of: [1], equals })).toBe(false);
    });

    it("does not mutate the inputs", () => {
        const array = [1];
        const of = [1, 2];
        isSubset({ array, of });

        expect(array).toEqual([1]);
        expect(of).toEqual([1, 2]);
    });

    it("stays fast for many distinct items with the default equality", () => {
        const array = Array.from({ length: 200_000 }, (_, index) => index);

        expect(isSubset({ array, of: [...array].reverse() })).toBe(true);
    });
});
