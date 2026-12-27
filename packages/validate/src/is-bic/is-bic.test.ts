import { describe, expect, it } from "vitest";
import { isBic } from "./is-bic.js";

describe("isBic", () => {
    it("accepts 8 or 11 characters", () => {
        expect(isBic("DEUTDEFF")).toBe(true);
        expect(isBic("DEUTDEFF500")).toBe(true);
        expect(isBic("deutdeff")).toBe(true);
        expect(isBic("DEUT")).toBe(false);
        expect(isBic("nope")).toBe(false);
        expect(isBic("")).toBe(false);
        expect(isBic("DEUT DEFF")).toBe(false);
        expect(isBic("DEUTDEF!")).toBe(false);
        expect(isBic("1EUTDEFF")).toBe(false);
        expect(isBic("DEUTD3FF")).toBe(false);
    });

    it.each([
        { input: "👨‍👩‍👧", expected: false },
        { input: "e\u0301", expected: false },
        { input: "\r\n", expected: false },
        { input: "\uD800", expected: false },
        { input: "مرحبا", expected: false },
        { input: "你好", expected: false },
    ])("returns the exact result for $input", ({ input, expected }) => {
        expect(isBic(input)).toBe(expected);
    });

    it("finishes a long hostile input quickly", () => {
        const start = performance.now();
        expect(isBic("A".repeat(100_000))).toBe(false);
        expect(performance.now() - start).toBeLessThan(3000);
    });
});
