import { describe, expect, it } from "vitest";
import { trimStart } from "./trim-start.js";

describe("trimStart", () => {
    it("trims one end", () => {
        expect(trimStart("  a  ")).toBe("a  ");
        expect(trimStart("")).toBe("");
        expect(trimStart({ text: "xxhello", characters: "x" })).toBe("hello");
        expect(trimStart("\u00A0a\u00A0")).toBe("a\u00A0");
    });

    it.each([
        { input: "", expected: "" },
        { input: "👨‍👩‍👧", expected: "👨‍👩‍👧" },
        { input: "e\u0301", expected: "e\u0301" },
        { input: "مرحبا", expected: "مرحبا" },
        { input: "你好", expected: "你好" },
        { input: "\uD800", expected: "\uD800" },
    ])("returns $expected for $input", ({ input, expected }) => {
        expect(trimStart(input)).toBe(expected);
    });

    it("does not change a frozen arguments object", () => {
        const input = Object.freeze({ text: "  a  " });
        expect(trimStart(input)).toBe("a  ");
        expect(input).toEqual({ text: "  a  " });
    });

    it("finishes a long scan quickly", () => {
        const text = `${" ".repeat(100_000)}a`;
        const started = Date.now();
        expect(trimStart(text)).toBe("a");
        expect(Date.now() - started).toBeLessThan(3000);
    });

    it("does not trim a Windows line end when characters is a line feed", () => {
        expect(trimStart({ text: "\r\na\r\n", characters: "\n" })).toBe(
            "\r\na\r\n",
        );
    });
});
