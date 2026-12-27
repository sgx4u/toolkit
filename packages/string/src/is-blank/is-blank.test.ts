import { describe, expect, it } from "vitest";
import { isBlank } from "./is-blank.js";

describe("isBlank", () => {
    it("accepts empty and unicode whitespace", () => {
        expect(isBlank("")).toBe(true);
        expect(isBlank(" \n\t")).toBe(true);
        expect(isBlank("\u00A0")).toBe(true);
        expect(isBlank("\u2003")).toBe(true);
        expect(isBlank("\uFEFF")).toBe(false);
        expect(isBlank("a")).toBe(false);
        expect(isBlank(" a ")).toBe(false);
    });

    it.each([
        { input: "👨‍👩‍👧", expected: false },
        { input: "e\u0301", expected: false },
        { input: "\r\n", expected: true },
        { input: "\uD800", expected: false },
        { input: "مرحبا", expected: false },
        { input: "你好", expected: false },
    ])("returns the exact result for $input", ({ input, expected }) => {
        expect(isBlank(input)).toBe(expected);
    });

    it("finishes a long whitespace string quickly", () => {
        const start = performance.now();
        expect(isBlank(" ".repeat(100_000))).toBe(true);
        expect(isBlank(" ".repeat(99_999) + "a")).toBe(false);
        expect(performance.now() - start).toBeLessThan(3000);
    });
});
