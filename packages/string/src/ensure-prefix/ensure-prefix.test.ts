import { describe, expect, it } from "vitest";
import { ensurePrefix } from "./ensure-prefix.js";

describe("ensurePrefix", () => {
    it("adds a prefix only when it is missing", () => {
        expect(ensurePrefix({ text: "hello", prefix: "x" })).toBe("xhello");
        expect(ensurePrefix({ text: "xhello", prefix: "x" })).toBe("xhello");
        expect(ensurePrefix({ text: "hello", prefix: "" })).toBe("hello");
    });

    it.each([
        { text: "", expected: "x" },
        { text: "👨‍👩‍👧", expected: "x👨‍👩‍👧" },
        { text: "e\u0301", expected: "xe\u0301" },
        { text: "مرحبا", expected: "xمرحبا" },
        { text: "你好", expected: "x你好" },
        { text: "\uD800", expected: "x\uD800" },
        { text: "\r\n", expected: "x\r\n" },
    ])("adds x to $text", ({ text, expected }) => {
        expect(ensurePrefix({ text, prefix: "x" })).toBe(expected);
    });

    it("adds a prefix that ends inside the first grapheme", () => {
        expect(ensurePrefix({ text: "e\u0301t", prefix: "e" })).toBe(
            "ee\u0301t",
        );
    });

    it("does not change a frozen arguments object", () => {
        const input = Object.freeze({ text: "hello", prefix: "x" });
        expect(ensurePrefix(input)).toBe("xhello");
        expect(input).toEqual({ text: "hello", prefix: "x" });
    });

    it("finishes a long scan quickly", () => {
        const text = "a".repeat(100_000);
        const started = Date.now();
        expect(ensurePrefix({ text, prefix: "a" })).toBe(text);
        expect(Date.now() - started).toBeLessThan(3000);
    });
});
