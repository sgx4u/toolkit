import { describe, expect, it } from "vitest";
import { exactlyOne } from "./exactly-one.js";

describe("exactlyOne", () => {
    it("is true when exactly one item is true, in any position", () => {
        expect(exactlyOne([true, false, false])).toBe(true);
        expect(exactlyOne([false, true, false])).toBe(true);
        expect(exactlyOne([false, false, true])).toBe(true);
    });

    it("is false when no item is true", () => {
        expect(exactlyOne([false, false, false])).toBe(false);
    });

    it("is false when two or more items are true", () => {
        expect(exactlyOne([true, true, false])).toBe(false);
        expect(exactlyOne([true, true, true])).toBe(false);
    });

    it("handles a single item", () => {
        expect(exactlyOne([true])).toBe(true);
        expect(exactlyOne([false])).toBe(false);
    });

    it("is false for an empty list", () => {
        expect(exactlyOne([])).toBe(false);
    });

    it("leaves a frozen input unchanged", () => {
        const values = Object.freeze([false, true, false]);

        expect(exactlyOne(values)).toBe(true);
        expect(values).toEqual([false, true, false]);
    });
});
