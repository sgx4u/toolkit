import { describe, expect, it } from "vitest";
import { splitByLength } from "./split-by-length.js";

describe("splitByLength", () => {
    it("cuts fixed-size pieces", () => {
        expect(splitByLength({ text: "abcdef", length: 2 })).toEqual([
            "ab",
            "cd",
            "ef",
        ]);
        expect(splitByLength({ text: "abcd", length: 3 })).toEqual([
            "abc",
            "d",
        ]);
        expect(splitByLength({ text: "", length: 2 })).toEqual([]);
        expect(splitByLength({ text: "👨‍👩‍👧ab", length: 1 })).toEqual([
            "👨‍👩‍👧",
            "a",
            "b",
        ]);
        expect(
            splitByLength({ text: "😀a", length: 1, unit: "codePoint" }),
        ).toEqual(["😀", "a"]);
    });

    it("clamps a bad length", () => {
        expect(splitByLength({ text: "ab", length: 0 })).toEqual([]);
        expect(splitByLength({ text: "ab", length: -1 })).toEqual([]);
        expect(splitByLength({ text: "abcd", length: 2.9 })).toEqual([
            "ab",
            "cd",
        ]);
        expect(splitByLength({ text: "ab", length: Number.NaN })).toEqual([]);
    });

    it("finishes a long input quickly", () => {
        const started = Date.now();
        expect(
            splitByLength({ text: "a".repeat(100_000), length: 10 }),
        ).toHaveLength(10_000);
        expect(Date.now() - started).toBeLessThan(3000);
    });
});
