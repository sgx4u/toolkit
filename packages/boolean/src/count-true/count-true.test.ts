import { describe, expect, it } from "vitest";
import { countTrue } from "./count-true.js";

describe("countTrue", () => {
    it("counts the true items of a mixed list", () => {
        expect(countTrue([true, false, true, false, true])).toBe(3);
    });

    it("returns the length when every item is true", () => {
        expect(countTrue([true, true, true])).toBe(3);
    });

    it("returns 0 when every item is false", () => {
        expect(countTrue([false, false])).toBe(0);
    });

    it("counts a list of one item", () => {
        expect(countTrue([true])).toBe(1);
        expect(countTrue([false])).toBe(0);
    });

    it("returns 0 for an empty list", () => {
        expect(countTrue([])).toBe(0);
    });

    it("does not change the input", () => {
        const values = Object.freeze([true, false, true]);

        expect(countTrue(values)).toBe(2);
        expect(values).toEqual([true, false, true]);
    });
});
