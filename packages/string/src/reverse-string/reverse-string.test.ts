import { describe, expect, it } from "vitest";
import { reverseString } from "./reverse-string.js";

describe("reverseString", () => {
    it("reverses graphemes", () => {
        expect(reverseString("ab")).toBe("ba");
        expect(reverseString("a😀b")).toBe("b😀a");
        expect(reverseString("")).toBe("");
        expect(reverseString("👨‍👩‍👧")).toBe("👨‍👩‍👧");
        expect(reverseString("e\u0301")).toBe("e\u0301");
        expect(reverseString("مرحبا")).toBe("ابحرم");
        expect(reverseString("你好")).toBe("好你");
        expect(reverseString("a\r\nb")).toBe("b\r\na");
        expect(reverseString("\uD800a")).toBe("a\uD800");
        expect(reverseString({ text: "😀a", unit: "codePoint" })).toBe("a😀");
        expect(reverseString({ text: "😀", unit: "codeUnit" })).toBe(
            "\uDE00\uD83D",
        );
    });

    it("does not change a frozen arguments object", () => {
        const input = Object.freeze({ text: "ab" });
        expect(reverseString(input)).toBe("ba");
        expect(input).toEqual({ text: "ab" });
    });

    it("finishes a long input quickly", () => {
        const text = `${"a".repeat(99_999)}b`;
        const started = Date.now();
        expect(reverseString(text).startsWith("b")).toBe(true);
        expect(Date.now() - started).toBeLessThan(3000);
    });
});
