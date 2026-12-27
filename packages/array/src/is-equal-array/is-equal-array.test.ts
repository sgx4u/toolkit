import { describe, expect, it } from "vitest";
import { isEqualArray } from "./is-equal-array.js";

describe("isEqualArray", () => {
    it("returns true for the same items in the same order", () => {
        expect(isEqualArray({ first: [1, 2, 3], second: [1, 2, 3] })).toBe(
            true,
        );
    });

    it("returns true for two empty arrays", () => {
        expect(isEqualArray({ first: [], second: [] })).toBe(true);
    });

    it("returns false for a different order", () => {
        expect(isEqualArray({ first: [1, 2], second: [2, 1] })).toBe(false);
    });

    it("returns false for different lengths, even with a shared prefix", () => {
        expect(isEqualArray({ first: [1, 2], second: [1, 2, 3] })).toBe(false);
        expect(isEqualArray({ first: [1, 2, 3], second: [1, 2] })).toBe(false);
        expect(isEqualArray({ first: [], second: [undefined] })).toBe(false);
    });

    it("returns false when one item differs, including the last", () => {
        expect(isEqualArray({ first: [1, 2, 3], second: [1, 2, 4] })).toBe(
            false,
        );
    });

    it("compares with SameValueZero by default", () => {
        expect(
            isEqualArray({ first: [Number.NaN], second: [Number.NaN] }),
        ).toBe(true);
        expect(isEqualArray({ first: [-0], second: [0] })).toBe(true);
        expect(isEqualArray({ first: [1], second: ["1"] as never })).toBe(
            false,
        );
    });

    it("compares objects by reference by default", () => {
        const object = { id: 1 };

        expect(isEqualArray({ first: [object], second: [object] })).toBe(true);
        expect(isEqualArray({ first: [{ id: 1 }], second: [{ id: 1 }] })).toBe(
            false,
        );
    });

    it("uses a custom equals with first as left and second as right", () => {
        const calls: unknown[] = [];

        const result = isEqualArray({
            first: [{ id: 1 }, { id: 2 }],
            second: [{ id: 1 }, { id: 2 }],
            equals: ({ left, right }) => {
                calls.push([left.id, right.id]);
                return left.id === right.id;
            },
        });

        expect(result).toBe(true);
        expect(calls).toEqual([
            [1, 1],
            [2, 2],
        ]);
    });

    it("stops at the first unequal pair", () => {
        let calls = 0;

        const result = isEqualArray({
            first: [1, 2, 3],
            second: [9, 2, 3],
            equals: ({ left, right }) => {
                calls += 1;
                return left === right;
            },
        });

        expect(result).toBe(false);
        expect(calls).toBe(1);
    });

    it("does not mutate the inputs", () => {
        const first = Object.freeze([1]);
        const second = Object.freeze([1]);

        isEqualArray({ first, second });

        expect(first).toEqual([1]);
        expect(second).toEqual([1]);
    });
});
