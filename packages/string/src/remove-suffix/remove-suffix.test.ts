import { describe, expect, it } from "vitest";
import { removeSuffix } from "./remove-suffix.js";

describe("removeSuffix", () => {
    it("removes a matching suffix once", () => {
        expect(removeSuffix({ text: "hello", suffix: "x" })).toBe("hello");
        expect(removeSuffix({ text: "hellox", suffix: "x" })).toBe("hello");
        expect(removeSuffix({ text: "helloxx", suffix: "x" })).toBe("hellox");
        expect(removeSuffix({ text: "hello", suffix: "" })).toBe("hello");
    });

    it.each([
        { text: "", expected: "" },
        { text: "👨‍👩‍👧", expected: "👨‍👩‍👧" },
        { text: "e\u0301", expected: "e\u0301" },
        { text: "مرحبا", expected: "مرحبا" },
        { text: "你好", expected: "你好" },
        { text: "x\uD800", expected: "x\uD800" },
    ])("leaves $text unchanged without the suffix", ({ text, expected }) => {
        expect(removeSuffix({ text, suffix: "x" })).toBe(expected);
    });

    it("keeps a suffix that starts inside a grapheme", () => {
        expect(removeSuffix({ text: "te\u0301", suffix: "\u0301" })).toBe(
            "te\u0301",
        );
    });

    it("does not change a frozen arguments object", () => {
        const input = Object.freeze({ text: "hellox", suffix: "x" });
        expect(removeSuffix(input)).toBe("hello");
        expect(input).toEqual({ text: "hellox", suffix: "x" });
    });

    it("finishes a long scan quickly", () => {
        const text = `${"a".repeat(100_000)}x`;
        const started = Date.now();
        expect(removeSuffix({ text, suffix: "x" })).toBe("a".repeat(100_000));
        expect(Date.now() - started).toBeLessThan(3000);
    });
});
