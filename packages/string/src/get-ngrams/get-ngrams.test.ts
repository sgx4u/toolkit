import { describe, expect, it } from "vitest";
import { getNgrams } from "./get-ngrams.js";

describe("getNgrams", () => {
    it("returns overlapping slices", () => {
        expect(getNgrams("abcd")).toEqual(["ab", "bc", "cd"]);
        expect(getNgrams("hello")).toEqual(["he", "el", "ll", "lo"]);
        expect(getNgrams({ text: "ab", size: 5 })).toEqual([]);
        expect(getNgrams("")).toEqual([]);
        expect(getNgrams("👨‍👩‍👧")).toEqual([]);
        expect(getNgrams("e\u0301")).toEqual([]);
        expect(getNgrams("مرحبا")).toEqual(["مر", "رح", "حب", "با"]);
        expect(getNgrams("你好")).toEqual(["你好"]);
        expect(getNgrams({ text: "😀ab", unit: "codePoint" })).toEqual([
            "😀a",
            "ab",
        ]);
        expect(getNgrams({ text: "😀", unit: "codeUnit" })).toEqual([
            "\uD83D\uDE00",
        ]);
        expect(getNgrams("a\r\nb")).toEqual(["a\r\n", "\r\nb"]);
        expect(getNgrams("\uD800a")).toEqual(["\uD800a"]);
        expect(getNgrams({ text: "abcd", size: 1 })).toEqual([
            "a",
            "b",
            "c",
            "d",
        ]);
    });

    it("clamps a negative, fractional or NaN size", () => {
        expect(getNgrams({ text: "ab", size: 0 })).toEqual([]);
        expect(getNgrams({ text: "ab", size: -1 })).toEqual([]);
        expect(getNgrams({ text: "abcd", size: 2.9 })).toEqual([
            "ab",
            "bc",
            "cd",
        ]);
        expect(getNgrams({ text: "ab", size: Number.NaN })).toEqual([]);
    });

    it("returns a new array and does not change a frozen arguments object", () => {
        const input = Object.freeze({ text: "abcd" });
        const groups = getNgrams(input);
        groups.push("zz");
        expect(getNgrams(input)).toEqual(["ab", "bc", "cd"]);
        expect(input).toEqual({ text: "abcd" });
    });

    it("finishes a long input quickly", () => {
        const text = "a".repeat(100_000);
        const started = Date.now();
        expect(getNgrams(text)).toHaveLength(99_999);
        expect(Date.now() - started).toBeLessThan(3000);
    });
});
