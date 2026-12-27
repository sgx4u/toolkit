import { describe, expect, it } from "vitest";
import { trimEnd } from "./trim-end.js";

describe("trimEnd", () => {
    it("trims one end", () => {
        expect(trimEnd("  a  ")).toBe("  a");
        expect(trimEnd("")).toBe("");
        expect(trimEnd({ text: "helloxx", characters: "x" })).toBe("hello");
        expect(trimEnd("\u00A0a\u00A0")).toBe("\u00A0a");
    });

    it.each([
        { input: "", expected: "" },
        { input: "👨‍👩‍👧", expected: "👨‍👩‍👧" },
        { input: "e\u0301", expected: "e\u0301" },
        { input: "مرحبا", expected: "مرحبا" },
        { input: "你好", expected: "你好" },
        { input: "\uD800", expected: "\uD800" },
    ])("returns $expected for $input", ({ input, expected }) => {
        expect(trimEnd(input)).toBe(expected);
    });

    it("does not change a frozen arguments object", () => {
        const input = Object.freeze({ text: "  a  " });
        expect(trimEnd(input)).toBe("  a");
        expect(input).toEqual({ text: "  a  " });
    });

    it("finishes a long scan quickly", () => {
        const text = `a${" ".repeat(100_000)}`;
        const started = Date.now();
        expect(trimEnd(text)).toBe("a");
        expect(Date.now() - started).toBeLessThan(3000);
    });

    it("does not trim a Windows line end when characters is a line feed", () => {
        expect(trimEnd({ text: "\r\na\r\n", characters: "\n" })).toBe(
            "\r\na\r\n",
        );
    });
});
