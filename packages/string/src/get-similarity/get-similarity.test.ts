import { describe, expect, it } from "vitest";
import { getSimilarity } from "./get-similarity.js";

describe("getSimilarity", () => {
    it("scores 1 for equals and supports the other algorithms", () => {
        expect(getSimilarity({ first: "abc", second: "abc" })).toBe(1);
        expect(
            getSimilarity({
                first: "",
                second: "",
                algorithm: "normalized-levenshtein",
            }),
        ).toBe(1);
        expect(
            getSimilarity({ first: "ab", second: "ac", algorithm: "dice" }),
        ).toBeGreaterThanOrEqual(0);
        expect(getSimilarity({ first: "", second: "" })).toBe(1);
    });

    it("scores empty and unmatched texts as 0", () => {
        expect(getSimilarity({ first: "", second: "sitting" })).toBe(0);
        expect(getSimilarity({ first: "👨‍👩‍👧", second: "sitting" })).toBe(0);
        expect(getSimilarity({ first: "e\u0301", second: "sitting" })).toBe(0);
        expect(getSimilarity({ first: "مرحبا", second: "sitting" })).toBe(0);
        expect(getSimilarity({ first: "你好", second: "sitting" })).toBe(0);
        expect(
            getSimilarity({
                first: "a",
                second: "",
                algorithm: "normalized-levenshtein",
            }),
        ).toBe(0);
    });

    it("scores dice and jaro-winkler pairs", () => {
        expect(
            getSimilarity({ first: "", second: "", algorithm: "dice" }),
        ).toBe(1);
        expect(
            getSimilarity({ first: "a", second: "a", algorithm: "dice" }),
        ).toBe(1);
        expect(
            getSimilarity({ first: "a", second: "b", algorithm: "dice" }),
        ).toBe(0);
        expect(
            getSimilarity({ first: "ab", second: "a", algorithm: "dice" }),
        ).toBe(0);
        expect(
            getSimilarity({
                first: "night",
                second: "nacht",
                algorithm: "dice",
            }),
        ).toBe(0.25);
        expect(
            getSimilarity({
                first: "",
                second: "",
                algorithm: "jaro-winkler",
            }),
        ).toBe(1);
        expect(
            getSimilarity({
                first: "",
                second: "a",
                algorithm: "jaro-winkler",
            }),
        ).toBe(0);
        expect(
            getSimilarity({
                first: "abc",
                second: "xyz",
                algorithm: "jaro-winkler",
            }),
        ).toBe(0);
        expect(
            getSimilarity({
                first: "ab",
                second: "xb",
                algorithm: "jaro-winkler",
            }),
        ).toBeCloseTo(2 / 3, 4);
        expect(
            getSimilarity({
                first: "MARTHA",
                second: "MARHTA",
                algorithm: "jaro-winkler",
            }),
        ).toBeCloseTo(0.9611, 4);
    });

    it("compares the chosen unit", () => {
        const options = {
            first: "e\u0301",
            second: "e\u0300",
            algorithm: "normalized-levenshtein",
        } as const;
        expect(getSimilarity(options)).toBe(0);
        expect(getSimilarity({ ...options, unit: "codePoint" })).toBe(0.5);
        expect(
            getSimilarity({
                first: "a\r\nb",
                second: "a\r\nb",
            }),
        ).toBe(1);
        expect(
            getSimilarity({
                first: "\uD800",
                second: "\uD800",
            }),
        ).toBe(1);
    });

    it("returns undefined past the comparison bound", () => {
        const text = "a".repeat(4001);
        expect(getSimilarity({ first: text, second: text })).toBeUndefined();
    });

    it("does not change a frozen arguments object", () => {
        const input = Object.freeze({ first: "abc", second: "abc" });
        expect(getSimilarity(input)).toBe(1);
        expect(input).toEqual({ first: "abc", second: "abc" });
    });

    it("finishes a 100,000 character hostile input quickly", () => {
        const text = "a".repeat(100_000);
        const started = Date.now();
        getSimilarity({ first: text, second: text });
        expect(Date.now() - started).toBeLessThan(3000);
    });

    it("matches no letters of two swapped ones with Jaro-Winkler", () => {
        expect(getSimilarity({ first: "ab", second: "ba" })).toBe(0);
    });

    it("scores one empty text 0 with every algorithm", () => {
        for (const algorithm of [
            "dice",
            "normalized-levenshtein",
            "jaro-winkler",
        ] as const) {
            expect(getSimilarity({ first: "", second: "ab", algorithm })).toBe(
                0,
            );
            expect(getSimilarity({ first: "ab", second: "", algorithm })).toBe(
                0,
            );
        }
    });
});
