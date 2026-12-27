import { describe, expect, it } from "vitest";
import { isEan } from "./is-ean.js";

describe("isEan", () => {
    it("checks EAN-8 and EAN-13", () => {
        expect(isEan("4006381333931")).toBe(true);
        expect(isEan("4006381333932")).toBe(false);
        expect(isEan("96385074")).toBe(true);
        expect(isEan("96385075")).toBe(false);
        expect(isEan("4006381 333931")).toBe(true);
        expect(isEan("12345")).toBe(false);
        expect(isEan("")).toBe(false);
        expect(isEan("400638133393a")).toBe(false);
    });

    it.each([
        { input: "👨‍👩‍👧", expected: false },
        { input: "e\u0301", expected: false },
        { input: "\r\n", expected: false },
        { input: "\uD800", expected: false },
        { input: "مرحبا", expected: false },
        { input: "你好", expected: false },
    ])("returns the exact result for $input", ({ input, expected }) => {
        expect(isEan(input)).toBe(expected);
    });

    it("finishes a long hostile input quickly", () => {
        const start = performance.now();
        expect(isEan("1".repeat(100_000))).toBe(false);
        expect(performance.now() - start).toBeLessThan(3000);
    });
});
