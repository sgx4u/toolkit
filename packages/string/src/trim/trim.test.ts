import { describe, expect, it } from "vitest";
import { trim } from "./trim.js";

describe("trim", () => {
    it("trims whitespace and custom graphemes", () => {
        expect(trim("  hello  ")).toBe("hello");
        expect(trim({ text: "xxhelloxx", characters: "x" })).toBe("hello");
        expect(trim("\u00A0a\u00A0")).toBe("a");
        expect(trim("")).toBe("");
        expect(trim("\r\nhello\r\n")).toBe("hello");
        expect(trim({ text: "e\u0301x", characters: "x" })).toBe("e\u0301");
    });

    it.each([
        { input: "", expected: "" },
        { input: "👨‍👩‍👧", expected: "👨‍👩‍👧" },
        { input: "e\u0301", expected: "e\u0301" },
        { input: "مرحبا", expected: "مرحبا" },
        { input: "你好", expected: "你好" },
        { input: "\uD800", expected: "\uD800" },
    ])("returns $expected for $input", ({ input, expected }) => {
        expect(trim(input)).toBe(expected);
    });

    it("does not change a frozen arguments object", () => {
        const input = Object.freeze({ text: "xxhelloxx", characters: "x" });
        expect(trim(input)).toBe("hello");
        expect(input).toEqual({ text: "xxhelloxx", characters: "x" });
    });

    it("finishes a long scan quickly", () => {
        const text = `${" ".repeat(50_000)}a${" ".repeat(50_000)}`;
        const started = Date.now();
        expect(trim(text)).toBe("a");
        expect(Date.now() - started).toBeLessThan(3000);
    });

    it("does not trim a Windows line end when characters is a line feed", () => {
        expect(trim({ text: "\r\na\r\n", characters: "\n" })).toBe("\r\na\r\n");
    });
});
