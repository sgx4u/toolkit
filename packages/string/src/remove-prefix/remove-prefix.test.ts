import { describe, expect, it } from "vitest";
import { removePrefix } from "./remove-prefix.js";

describe("removePrefix", () => {
    it("removes a matching prefix once", () => {
        expect(removePrefix({ text: "hello", prefix: "x" })).toBe("hello");
        expect(removePrefix({ text: "xhello", prefix: "x" })).toBe("hello");
        expect(removePrefix({ text: "xxhello", prefix: "x" })).toBe("xhello");
        expect(removePrefix({ text: "hello", prefix: "" })).toBe("hello");
    });

    it.each([
        { text: "", expected: "" },
        { text: "👨‍👩‍👧", expected: "👨‍👩‍👧" },
        { text: "e\u0301", expected: "e\u0301" },
        { text: "مرحبا", expected: "مرحبا" },
        { text: "你好", expected: "你好" },
        { text: "\uD800x", expected: "\uD800x" },
    ])("leaves $text unchanged without the prefix", ({ text, expected }) => {
        expect(removePrefix({ text, prefix: "x" })).toBe(expected);
    });

    it("keeps a prefix that ends inside a grapheme", () => {
        expect(removePrefix({ text: "e\u0301t", prefix: "e" })).toBe(
            "e\u0301t",
        );
    });

    it("does not change a frozen arguments object", () => {
        const input = Object.freeze({ text: "xhello", prefix: "x" });
        expect(removePrefix(input)).toBe("hello");
        expect(input).toEqual({ text: "xhello", prefix: "x" });
    });

    it("finishes a long scan quickly", () => {
        const text = `x${"a".repeat(100_000)}`;
        const started = Date.now();
        expect(removePrefix({ text, prefix: "x" })).toBe("a".repeat(100_000));
        expect(Date.now() - started).toBeLessThan(3000);
    });
});
