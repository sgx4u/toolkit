import { describe, expect, it } from "vitest";
import { getHammingDistance } from "./get-hamming-distance.js";

describe("getHammingDistance", () => {
    it("counts differing positions of equal length", () => {
        expect(getHammingDistance({ first: "kitten", second: "kitten" })).toBe(
            0,
        );
        expect(getHammingDistance({ first: "ab", second: "ac" })).toBe(1);
        expect(
            getHammingDistance({ first: "karolin", second: "kathrin" }),
        ).toBe(3);
        expect(getHammingDistance({ first: "", second: "" })).toBe(0);
        expect(getHammingDistance({ first: "abc", second: "abc" })).toBe(0);
    });

    it("returns undefined when the lengths differ", () => {
        expect(
            getHammingDistance({ first: "ab", second: "abc" }),
        ).toBeUndefined();
        expect(
            getHammingDistance({ first: "", second: "kat" }),
        ).toBeUndefined();
        expect(
            getHammingDistance({ first: "👨‍👩‍👧", second: "kat" }),
        ).toBeUndefined();
        expect(
            getHammingDistance({ first: "e\u0301", second: "kat" }),
        ).toBeUndefined();
        expect(
            getHammingDistance({ first: "مرحبا", second: "kat" }),
        ).toBeUndefined();
        expect(
            getHammingDistance({ first: "你好", second: "kat" }),
        ).toBeUndefined();
    });

    it("counts the chosen unit", () => {
        expect(
            getHammingDistance({
                first: "e\u0301",
                second: "e\u0300",
            }),
        ).toBe(1);
        expect(
            getHammingDistance({
                first: "e\u0301",
                second: "ea",
                unit: "codePoint",
            }),
        ).toBe(1);
        expect(
            getHammingDistance({
                first: "a\r\nb",
                second: "a\r\nc",
            }),
        ).toBe(1);
        expect(
            getHammingDistance({
                first: "\uD800",
                second: "\uD801",
            }),
        ).toBe(1);
    });

    it("does not change a frozen arguments object", () => {
        const input = Object.freeze({ first: "kar", second: "kat" });
        expect(getHammingDistance(input)).toBe(1);
        expect(input).toEqual({ first: "kar", second: "kat" });
    });

    it("finishes a 100,000 character hostile input quickly", () => {
        const text = "a".repeat(100_000);
        const started = Date.now();
        expect(getHammingDistance({ first: text, second: text })).toBe(0);
        expect(Date.now() - started).toBeLessThan(3000);
    });
});
