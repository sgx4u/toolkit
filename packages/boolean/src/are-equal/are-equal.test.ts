import { describe, expect, it } from "vitest";
import { areEqual } from "./are-equal.js";

describe("areEqual", () => {
    it("returns true when every item is true", () => {
        expect(areEqual([true, true, true])).toBe(true);
    });

    it("returns true when every item is false", () => {
        expect(areEqual([false, false, false])).toBe(true);
    });

    it("returns false when the odd item is first, in the middle or last", () => {
        expect(areEqual([false, true, true])).toBe(false);
        expect(areEqual([true, false, true])).toBe(false);
        expect(areEqual([true, true, false])).toBe(false);
        expect(areEqual([true, false, false])).toBe(false);
        expect(areEqual([false, true, false])).toBe(false);
        expect(areEqual([false, false, true])).toBe(false);
    });

    it("returns true for one item", () => {
        expect(areEqual([true])).toBe(true);
        expect(areEqual([false])).toBe(true);
    });

    it("returns true for an empty array", () => {
        expect(areEqual([])).toBe(true);
    });

    it("does not change the input", () => {
        const values = Object.freeze([true, false, true]);

        expect(areEqual(values)).toBe(false);
        expect(values).toEqual([true, false, true]);
    });
});
