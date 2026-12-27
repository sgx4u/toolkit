import { describe, expect, it } from "vitest";
import { sliceString } from "./slice-string.js";

describe("sliceString", () => {
    it("matches slice for graphemes and code units", () => {
        expect(sliceString({ text: "hello", start: 1, end: 4 })).toBe("ell");
        expect(sliceString({ text: "hello", start: -2 })).toBe("lo");
        expect(sliceString("hello")).toBe("hello");
        expect(sliceString({ text: "👨‍👩‍👧‍👦", start: 0, end: 1 })).toBe("👨‍👩‍👧‍👦");
        expect(
            sliceString({
                text: "👨‍👩‍👧‍👦",
                start: 0,
                end: 1,
                unit: "codePoint",
            }).length,
        ).toBeGreaterThan(0);
        expect(
            sliceString({ text: "😀a", start: 0, end: 1, unit: "codeUnit" }),
        ).toBe("\uD83D");
        expect(sliceString({ text: "", start: 1, end: 4 })).toBe("");
        expect(sliceString({ text: "👨‍👩‍👧", start: 1, end: 4 })).toBe("");
        expect(sliceString({ text: "e\u0301", start: 1, end: 4 })).toBe("");
        expect(sliceString({ text: "مرحبا", start: 1, end: 4 })).toBe("رحب");
        expect(sliceString({ text: "你好", start: 1, end: 4 })).toBe("好");
        expect(sliceString({ text: "hello", start: 4, end: 1 })).toBe("");
        expect(sliceString({ text: "a\r\nb", start: 1, end: 2 })).toBe("\r\n");
        expect(sliceString({ text: "\uD800a", start: 0, end: 1 })).toBe(
            "\uD800",
        );
    });

    it("clamps fractional and NaN indexes", () => {
        expect(sliceString({ text: "hello", start: 1.8, end: 3.2 })).toBe("el");
        expect(sliceString({ text: "hello", start: Number.NaN, end: 2 })).toBe(
            "he",
        );
        expect(sliceString({ text: "hello", start: -1.2 })).toBe("o");
    });

    it("rebuilds the original when the grapheme slices are concatenated", () => {
        const text = "a😀e\u0301b";
        const left = sliceString({ text, start: 0, end: 2 });
        const middle = sliceString({ text, start: 2, end: 3 });
        const right = sliceString({ text, start: 3 });
        expect(left + middle + right).toBe(text);
    });

    it("does not change a frozen arguments object", () => {
        const input = Object.freeze({ text: "hello", start: 1, end: 4 });
        expect(sliceString(input)).toBe("ell");
        expect(input).toEqual({ text: "hello", start: 1, end: 4 });
    });

    it("finishes a long input quickly", () => {
        const text = "a".repeat(100_000);
        const started = Date.now();
        expect(sliceString({ text, start: 10, end: 20 })).toBe("a".repeat(10));
        expect(Date.now() - started).toBeLessThan(3000);
    });
});
