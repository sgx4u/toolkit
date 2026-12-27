import { describe, expect, it } from "vitest";
import { isMajorityTrue } from "./is-majority-true.js";

describe("isMajorityTrue", () => {
    it("returns true when more items are true than false", () => {
        expect(isMajorityTrue([true, true, false])).toBe(true);
        expect(isMajorityTrue([false, true, true, true, false])).toBe(true);
    });

    it("returns false when more items are false than true", () => {
        expect(isMajorityTrue([true, false, false])).toBe(false);
        expect(isMajorityTrue([false, false, true, false, true])).toBe(false);
    });

    it("returns false on a tie", () => {
        expect(isMajorityTrue([true, false])).toBe(false);
        expect(isMajorityTrue([true, true, false, false])).toBe(false);
    });

    it("handles a single item", () => {
        expect(isMajorityTrue([true])).toBe(true);
        expect(isMajorityTrue([false])).toBe(false);
    });

    it("returns false for an empty array", () => {
        expect(isMajorityTrue([])).toBe(false);
    });

    it("does not mutate the input", () => {
        const values = Object.freeze([true, false, true]);

        expect(isMajorityTrue(values)).toBe(true);
        expect(values).toEqual([true, false, true]);
    });
});
