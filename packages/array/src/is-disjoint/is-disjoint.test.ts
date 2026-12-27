import { describe, expect, it } from "vitest";
import { isDisjoint } from "./is-disjoint.js";

describe("isDisjoint", () => {
    it("is true when no item is shared", () => {
        expect(isDisjoint({ first: [1, 2], second: [3, 4] })).toBe(true);
    });

    it("is false when one item is shared", () => {
        expect(isDisjoint({ first: [1, 2], second: [2, 3] })).toBe(false);
    });

    it("is true when either array, or both, are empty", () => {
        expect(isDisjoint({ first: [], second: [1] })).toBe(true);
        expect(isDisjoint({ first: [1], second: [] })).toBe(true);
        expect(isDisjoint({ first: [], second: [] })).toBe(true);
    });

    it("ignores repeats", () => {
        expect(isDisjoint({ first: [1, 1], second: [2, 2] })).toBe(true);
        expect(isDisjoint({ first: [1, 1], second: [2, 1] })).toBe(false);
    });

    it("treats NaN as equal to NaN and 0 as equal to -0 by default", () => {
        expect(isDisjoint({ first: [NaN], second: [NaN] })).toBe(false);
        expect(isDisjoint({ first: [0], second: [-0] })).toBe(false);
    });

    it("compares objects by identity by default", () => {
        const shared = { id: 1 };

        expect(isDisjoint({ first: [{ id: 1 }], second: [{ id: 1 }] })).toBe(
            true,
        );
        expect(isDisjoint({ first: [shared], second: [shared] })).toBe(false);
    });

    it("uses equals", () => {
        const equals = ({ left, right }: { left: string; right: string }) =>
            left.toLowerCase() === right.toLowerCase();

        expect(isDisjoint({ first: ["a"], second: ["A"], equals })).toBe(false);
        expect(isDisjoint({ first: ["a"], second: ["b"], equals })).toBe(true);
    });

    it("gives equals the item of first as left", () => {
        const equals = ({ left, right }: { left: number; right: number }) =>
            right === left * 10;

        expect(isDisjoint({ first: [1], second: [10], equals })).toBe(false);
        expect(isDisjoint({ first: [10], second: [1], equals })).toBe(true);
    });

    it("does not mutate the inputs", () => {
        const first = [1, 2];
        const second = [3];
        isDisjoint({ first, second });

        expect(first).toEqual([1, 2]);
        expect(second).toEqual([3]);
    });

    it("stays fast for many distinct items with the default equality", () => {
        const first = Array.from({ length: 200_000 }, (_, index) => index);
        const second = Array.from(
            { length: 200_000 },
            (_, index) => index + 200_000,
        );

        expect(isDisjoint({ first, second })).toBe(true);
    });
});
