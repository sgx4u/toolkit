import { describe, expect, it } from "vitest";
import { getLevenshteinDistance } from "./get-levenshtein-distance.js";

describe("getLevenshteinDistance", () => {
    it("counts grapheme edits", () => {
        expect(getLevenshteinDistance({ first: "cat", second: "cut" })).toBe(1);
        expect(getLevenshteinDistance({ first: "ab", second: "ba" })).toBe(2);
        expect(getLevenshteinDistance({ first: "", second: "" })).toBe(0);
        expect(
            getLevenshteinDistance({ first: "kitten", second: "sitting" }),
        ).toBe(3);
        expect(getLevenshteinDistance({ first: "", second: "abc" })).toBe(3);
        expect(getLevenshteinDistance({ first: "abc", second: "" })).toBe(3);
    });

    it("counts the chosen unit", () => {
        expect(
            getLevenshteinDistance({
                first: "e\u0301",
                second: "e\u0300",
            }),
        ).toBe(1);
        expect(
            getLevenshteinDistance({
                first: "e\u0301",
                second: "e\u0300",
                unit: "codePoint",
            }),
        ).toBe(1);
        expect(
            getLevenshteinDistance({
                first: "😀",
                second: "😁",
                unit: "codeUnit",
            }),
        ).toBe(1);
    });

    it("handles emoji, combining marks, CRLF and lone surrogates", () => {
        expect(getLevenshteinDistance({ first: "👨‍👩‍👧", second: "cut" })).toBe(3);
        expect(
            getLevenshteinDistance({ first: "e\u0301", second: "cut" }),
        ).toBe(3);
        expect(getLevenshteinDistance({ first: "a\r\nb", second: "ab" })).toBe(
            1,
        );
        expect(getLevenshteinDistance({ first: "\uD800a", second: "a" })).toBe(
            1,
        );
        expect(getLevenshteinDistance({ first: "مرحبا", second: "cut" })).toBe(
            5,
        );
        expect(getLevenshteinDistance({ first: "你好", second: "cut" })).toBe(
            3,
        );
    });

    it("returns undefined past the comparison bound", () => {
        const text = "a".repeat(4001);
        expect(
            getLevenshteinDistance({ first: text, second: text }),
        ).toBeUndefined();
    });

    it("does not change a frozen arguments object", () => {
        const input = Object.freeze({ first: "cat", second: "cut" });
        expect(getLevenshteinDistance(input)).toBe(1);
        expect(input).toEqual({ first: "cat", second: "cut" });
    });

    it("finishes a 100,000 character hostile input quickly", () => {
        const text = `${"a".repeat(50_000)}${"b".repeat(50_000)}`;
        const started = Date.now();
        getLevenshteinDistance({ first: text, second: `${text}c` });
        expect(Date.now() - started).toBeLessThan(3000);
    });
});
