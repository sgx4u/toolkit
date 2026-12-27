import { describe, expect, it } from "vitest";
import { isIsbn } from "./is-isbn.js";

describe("isIsbn", () => {
    it("checks ISBN-10 and ISBN-13", () => {
        expect(isIsbn("0-306-40615-2")).toBe(true);
        expect(isIsbn("978-0-306-40615-7")).toBe(true);
        expect(isIsbn("978-3-16-148410-0")).toBe(true);
        expect(isIsbn("0-306-40615-3")).toBe(false);
        expect(isIsbn("978-3-16-148410-1")).toBe(false);
        expect(isIsbn("080442957X")).toBe(true);
        expect(isIsbn("080442957x")).toBe(true);
        expect(isIsbn("")).toBe(false);
        expect(isIsbn("123")).toBe(false);
        expect(isIsbn("030640615A")).toBe(false);
        expect(isIsbn("03064061A2")).toBe(false);
        expect(isIsbn("978030640615A")).toBe(false);
        expect(isIsbn("9791234567896")).toBe(true);
        expect(isIsbn("9791234567890")).toBe(false);
    });

    it.each([
        { input: "👨‍👩‍👧", expected: false },
        { input: "e\u0301", expected: false },
        { input: "\r\n", expected: false },
        { input: "\uD800", expected: false },
        { input: "مرحبا", expected: false },
        { input: "你好", expected: false },
    ])("returns the exact result for $input", ({ input, expected }) => {
        expect(isIsbn(input)).toBe(expected);
    });

    it("finishes a long hostile input quickly", () => {
        const start = performance.now();
        expect(isIsbn("1-".repeat(50_000))).toBe(false);
        expect(performance.now() - start).toBeLessThan(3000);
    });
});
