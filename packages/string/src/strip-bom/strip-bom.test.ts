import { describe, expect, it } from "vitest";
import { stripBom } from "./strip-bom.js";

describe("stripBom", () => {
    it("removes one leading BOM", () => {
        expect(stripBom("\uFEFFhello")).toBe("hello");
        expect(stripBom("\uFEFF\uFEFFhello")).toBe("\uFEFFhello");
        expect(stripBom("hello")).toBe("hello");
        expect(stripBom("")).toBe("");
        expect(stripBom("\uFEFF")).toBe("");
    });

    it.each([
        { input: "👨‍👩‍👧", expected: "👨\u200d👩\u200d👧" },
        { input: "e\u0301", expected: "e\u0301" },
        { input: "\uFEFF\r\n", expected: "\r\n" },
        { input: "\uD800", expected: "\uD800" },
        { input: "مرحبا", expected: "مرحبا" },
        { input: "你好", expected: "你好" },
    ])("returns the exact result for $input", ({ input, expected }) => {
        expect(stripBom(input)).toBe(expected);
    });

    it("finishes a long string quickly", () => {
        const start = performance.now();
        expect(stripBom("\uFEFF" + "a".repeat(100_000))).toHaveLength(100_000);
        expect(performance.now() - start).toBeLessThan(3000);
    });
});
