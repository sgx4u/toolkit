import { describe, expect, it } from "vitest";
import { getDamerauLevenshteinDistance } from "./get-damerau-levenshtein-distance.js";

describe("getDamerauLevenshteinDistance", () => {
    it("counts transpositions and ordinary edits", () => {
        expect(
            getDamerauLevenshteinDistance({
                first: "kitten",
                second: "kitten",
            }),
        ).toBe(0);
        expect(
            getDamerauLevenshteinDistance({ first: "ab", second: "ba" }),
        ).toBe(1);
        expect(
            getDamerauLevenshteinDistance({ first: "abcd", second: "acbd" }),
        ).toBe(1);
        expect(
            getDamerauLevenshteinDistance({
                first: "kitten",
                second: "sitting",
            }),
        ).toBe(3);
        expect(
            getDamerauLevenshteinDistance({ first: "", second: "abc" }),
        ).toBe(3);
        expect(
            getDamerauLevenshteinDistance({ first: "abc", second: "" }),
        ).toBe(3);
        expect(
            getDamerauLevenshteinDistance({ first: "abc", second: "ab" }),
        ).toBe(1);
        expect(
            getDamerauLevenshteinDistance({ first: "ca", second: "abc" }),
        ).toBe(2);
        expect(
            getDamerauLevenshteinDistance({ first: "abc", second: "ca" }),
        ).toBe(2);
        expect(
            getDamerauLevenshteinDistance({
                first: "abcdef",
                second: "badcfe",
            }),
        ).toBe(3);
    });

    it("keeps the triangle inequality on the classic pair", () => {
        expect(
            getDamerauLevenshteinDistance({ first: "ca", second: "ac" }),
        ).toBe(1);
        expect(
            getDamerauLevenshteinDistance({ first: "ac", second: "abc" }),
        ).toBe(1);
        expect(
            getDamerauLevenshteinDistance({ first: "ca", second: "abc" }),
        ).toBe(2);
    });

    it("handles emoji, combining marks, CRLF and lone surrogates", () => {
        expect(getDamerauLevenshteinDistance({ first: "", second: "ba" })).toBe(
            2,
        );
        expect(
            getDamerauLevenshteinDistance({ first: "👨‍👩‍👧", second: "ba" }),
        ).toBe(2);
        expect(
            getDamerauLevenshteinDistance({
                first: "e\u0301",
                second: "ba",
            }),
        ).toBe(2);
        expect(
            getDamerauLevenshteinDistance({ first: "a\r\nb", second: "ba" }),
        ).toBe(2);
        expect(
            getDamerauLevenshteinDistance({
                first: "\uD800a",
                second: "a",
            }),
        ).toBe(1);
        expect(
            getDamerauLevenshteinDistance({
                first: "ab",
                second: "ba",
                unit: "codeUnit",
            }),
        ).toBe(1);
    });

    it("returns undefined past the comparison bound", () => {
        const text = "a".repeat(4001);
        expect(
            getDamerauLevenshteinDistance({ first: text, second: text }),
        ).toBeUndefined();
    });

    it("does not change a frozen arguments object", () => {
        const input = Object.freeze({ first: "ab", second: "ba" });
        expect(getDamerauLevenshteinDistance(input)).toBe(1);
        expect(input).toEqual({ first: "ab", second: "ba" });
    });

    it("finishes a 100,000 character hostile input quickly", () => {
        const text = "a".repeat(100_000);
        const started = Date.now();
        getDamerauLevenshteinDistance({ first: text, second: `${text}b` });
        expect(Date.now() - started).toBeLessThan(3000);
    });

    it.each([
        ["abcd", "xy", 4],
        ["ab", "wxyz", 4],
        ["xabc", "yxab", 2],
        ["xaby", "zbaw", 3],
        ["abcde", "xacey", 4],
    ])("compares %j with %j", (first, second, expected) => {
        expect(getDamerauLevenshteinDistance({ first, second })).toBe(expected);
    });

    it.each([
        ["a", "xyab", 3],
        ["xyab", "a", 3],
        ["ca", "abc", 2],
        ["a", "bcda", 3],
    ])(
        "counts the insertions and swaps between %j and %j",
        (first, second, distance) => {
            expect(getDamerauLevenshteinDistance({ first, second })).toBe(
                distance,
            );
        },
    );
});
