import { describe, expect, it } from "vitest";
import { isEqualText } from "./is-equal-text.js";

describe("isEqualText", () => {
    it("compares after NFC normalization", () => {
        expect(isEqualText({ first: "café", second: "cafe\u0301" })).toBe(true);
        expect(isEqualText({ first: "Hello", second: "Hello" })).toBe(true);
        expect(isEqualText({ first: "Hello", second: "hello" })).toBe(false);
        expect(isEqualText({ first: "", second: "" })).toBe(true);
    });

    it("honours case and diacritics options", () => {
        expect(
            isEqualText({
                first: "Hello",
                second: "hello",
                ignoreCase: true,
            }),
        ).toBe(true);
        expect(
            isEqualText({
                first: "Café",
                second: "Cafe",
                ignoreDiacritics: true,
            }),
        ).toBe(true);
        expect(
            isEqualText({
                first: "I",
                second: "i",
                ignoreCase: true,
                locale: "tr",
            }),
        ).toBe(false);
        expect(
            isEqualText({
                first: "Hello",
                second: "hello",
                ignoreCase: true,
                locale: "en_US",
            }),
        ).toBe(true);
    });

    it("does not change a frozen arguments object", () => {
        const input = Object.freeze({ first: "a", second: "a" });
        expect(isEqualText(input)).toBe(true);
        expect(input).toEqual({ first: "a", second: "a" });
    });

    it("finishes a long input quickly", () => {
        const text = "a".repeat(100_000);
        const started = Date.now();
        expect(isEqualText({ first: text, second: text })).toBe(true);
        expect(Date.now() - started).toBeLessThan(3000);
    });

    it("reads a long run of combining marks in linear time", () => {
        const text = `a${"\u0301\u0323".repeat(100_000)}`;
        const started = Date.now();
        expect(isEqualText({ first: text, second: text })).toBe(true);
        expect(Date.now() - started).toBeLessThan(3000);
    });
});

describe("isEqualText Greek final sigma", () => {
    it("ignores it with ignoreCase", () => {
        expect(
            isEqualText({ first: "οδος", second: "οδοσ", ignoreCase: true }),
        ).toBe(true);
        expect(
            isEqualText({ first: "οδοσ", second: "ΟΔΟΣ", ignoreCase: true }),
        ).toBe(true);
    });
});
