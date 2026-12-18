import { describe, expect, it } from "vitest";
import { isPermutationOf } from "./is-permutation-of.js";

describe("isPermutationOf", () => {
    it("is true for the same items in another order", () => {
        expect(isPermutationOf({ first: [1, 2, 1], second: [1, 1, 2] })).toBe(
            true,
        );
    });

    it("is true for equal arrays and for two empty arrays", () => {
        expect(isPermutationOf({ first: [1, 2], second: [1, 2] })).toBe(true);
        expect(isPermutationOf({ first: [], second: [] })).toBe(true);
    });

    it("is false when the counts differ", () => {
        expect(isPermutationOf({ first: [1, 2, 2], second: [1, 1, 2] })).toBe(
            false,
        );
    });

    it("is false when the lengths differ", () => {
        expect(isPermutationOf({ first: [1, 2, 2], second: [1, 2] })).toBe(
            false,
        );
        expect(isPermutationOf({ first: [1, 2], second: [1, 2, 2] })).toBe(
            false,
        );
        expect(isPermutationOf({ first: [], second: [1] })).toBe(false);
    });

    it("is false when an item is missing from second", () => {
        expect(isPermutationOf({ first: [1, 2], second: [1, 3] })).toBe(false);
    });

    it("treats NaN as equal to NaN and 0 as equal to -0 by default", () => {
        expect(isPermutationOf({ first: [NaN, 0], second: [-0, NaN] })).toBe(
            true,
        );
    });

    it("compares objects by identity by default", () => {
        const item = { id: 1 };

        expect(isPermutationOf({ first: [item], second: [{ id: 1 }] })).toBe(
            false,
        );
        expect(isPermutationOf({ first: [item], second: [item] })).toBe(true);
    });

    it("uses equals", () => {
        const equals = ({ left, right }: { left: string; right: string }) =>
            left.toLowerCase() === right.toLowerCase();

        expect(
            isPermutationOf({
                first: ["a", "B", "a"],
                second: ["A", "a", "b"],
                equals,
            }),
        ).toBe(true);
        expect(
            isPermutationOf({
                first: ["a", "B", "a"],
                second: ["A", "b", "b"],
                equals,
            }),
        ).toBe(false);
    });

    it("gives equals the item of first as left and the item of second as right", () => {
        const equals = ({ left, right }: { left: number; right: number }) =>
            right === left * 10;

        expect(
            isPermutationOf({ first: [1, 2], second: [20, 10], equals }),
        ).toBe(true);
        expect(
            isPermutationOf({ first: [10, 20], second: [1, 2], equals }),
        ).toBe(false);
    });

    it("does not mutate the inputs", () => {
        const first = [1, 2];
        const second = [2, 1];
        isPermutationOf({ first, second, equals: () => true });
        isPermutationOf({ first, second });

        expect(first).toEqual([1, 2]);
        expect(second).toEqual([2, 1]);
    });

    it("stays fast for many distinct items with the default equality", () => {
        const first = Array.from({ length: 200_000 }, (_, index) => index);
        const second = [...first].reverse();

        expect(isPermutationOf({ first, second })).toBe(true);
    });
});
