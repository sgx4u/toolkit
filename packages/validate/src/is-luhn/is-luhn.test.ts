import { describe, expect, it } from "vitest";
import { isLuhn } from "./is-luhn.js";

describe("isLuhn", () => {
    it("checks the Visa test number", () => {
        expect(isLuhn("4242424242424242")).toBe(true);
        expect(isLuhn("4242424242424243")).toBe(false);
        expect(isLuhn("79927398713")).toBe(true);
        expect(isLuhn("7992 7398 713")).toBe(true);
        expect(isLuhn("7992-7398-713")).toBe(true);
        expect(isLuhn("abc")).toBe(false);
        expect(isLuhn("")).toBe(false);
        expect(isLuhn(" - ")).toBe(false);
    });

    it.each([
        { input: "👨‍👩‍👧", expected: false },
        { input: "e\u0301", expected: false },
        { input: "\r\n", expected: false },
        { input: "\uD800", expected: false },
        { input: "مرحبا", expected: false },
        { input: "你好", expected: false },
    ])("returns the exact result for $input", ({ input, expected }) => {
        expect(isLuhn(input)).toBe(expected);
    });

    it("finishes a long hostile input quickly", () => {
        const start = performance.now();
        expect(isLuhn(`${"9".repeat(99_999)}a`)).toBe(false);
        expect(performance.now() - start).toBeLessThan(3000);
    });
});
