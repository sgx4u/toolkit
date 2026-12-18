import { describe, expect, it } from "vitest";
import { isSuperset } from "./is-superset.js";

describe("isSuperset", () => {
    it("is true when array holds every item of of", () => {
        expect(isSuperset({ array: [3, 2, 1], of: [1, 2] })).toBe(true);
    });

    it("is false when one item of of is missing from array", () => {
        expect(isSuperset({ array: [1, 2, 3], of: [1, 4] })).toBe(false);
    });

    it("is true for the same items and for an empty of", () => {
        expect(isSuperset({ array: [1, 2], of: [1, 2] })).toBe(true);
        expect(isSuperset({ array: [1], of: [] })).toBe(true);
        expect(isSuperset({ array: [], of: [] })).toBe(true);
    });

    it("is false for an empty array and a non-empty of", () => {
        expect(isSuperset({ array: [], of: [1] })).toBe(false);
    });

    it("ignores repeats", () => {
        expect(isSuperset({ array: [1], of: [1, 1] })).toBe(true);
        expect(isSuperset({ array: [1, 1], of: [1] })).toBe(true);
    });

    it("treats NaN as equal to NaN and 0 as equal to -0 by default", () => {
        expect(isSuperset({ array: [-0, NaN], of: [NaN, 0] })).toBe(true);
    });

    it("uses equals", () => {
        expect(
            isSuperset({
                array: ["A"],
                of: ["a"],
                equals: ({ left, right }) =>
                    left.toLowerCase() === right.toLowerCase(),
            }),
        ).toBe(true);
    });

    it("gives equals the item of array as left and the item of of as right", () => {
        const equals = ({ left, right }: { left: number; right: number }) =>
            right === left * 10;

        expect(isSuperset({ array: [1], of: [10], equals })).toBe(true);
        expect(isSuperset({ array: [10], of: [1], equals })).toBe(false);
    });

    it("does not mutate the inputs", () => {
        const array = [1, 2];
        const of = [1];
        isSuperset({ array, of });

        expect(array).toEqual([1, 2]);
        expect(of).toEqual([1]);
    });

    it("stays fast for many distinct items with the default equality", () => {
        const array = Array.from({ length: 200_000 }, (_, index) => index);

        expect(isSuperset({ array, of: [...array].reverse() })).toBe(true);
    });
});
