import { describe, expect, it } from "vitest";
import { ensureSuffix } from "./ensure-suffix.js";

describe("ensureSuffix", () => {
    it("adds a suffix only when it is missing", () => {
        expect(ensureSuffix({ text: "hello", suffix: "x" })).toBe("hellox");
        expect(ensureSuffix({ text: "hellox", suffix: "x" })).toBe("hellox");
        expect(ensureSuffix({ text: "hello", suffix: "" })).toBe("hello");
    });

    it.each([
        { text: "", expected: "x" },
        { text: "👨‍👩‍👧", expected: "👨‍👩‍👧x" },
        { text: "e\u0301", expected: "e\u0301x" },
        { text: "مرحبا", expected: "مرحباx" },
        { text: "你好", expected: "你好x" },
        { text: "\uD800", expected: "\uD800x" },
        { text: "\r\n", expected: "\r\nx" },
    ])("adds x to $text", ({ text, expected }) => {
        expect(ensureSuffix({ text, suffix: "x" })).toBe(expected);
    });

    it("adds a suffix that starts inside the last grapheme", () => {
        expect(ensureSuffix({ text: "te\u0301", suffix: "\u0301" })).toBe(
            "te\u0301\u0301",
        );
    });

    it("does not change a frozen arguments object", () => {
        const input = Object.freeze({ text: "hello", suffix: "x" });
        expect(ensureSuffix(input)).toBe("hellox");
        expect(input).toEqual({ text: "hello", suffix: "x" });
    });

    it("finishes a long scan quickly", () => {
        const text = "a".repeat(100_000);
        const started = Date.now();
        expect(ensureSuffix({ text, suffix: "a" })).toBe(text);
        expect(Date.now() - started).toBeLessThan(3000);
    });
});
