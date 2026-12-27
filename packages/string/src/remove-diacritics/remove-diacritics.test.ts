import { describe, expect, it } from "vitest";
import { removeDiacritics } from "./remove-diacritics.js";

describe("removeDiacritics", () => {
    it("removes combining marks and maps a few Latin letters", () => {
        expect(removeDiacritics("Café")).toBe("Cafe");
        expect(removeDiacritics("Å")).toBe("A");
        expect(removeDiacritics("ß")).toBe("ss");
        expect(removeDiacritics("")).toBe("");
        expect(removeDiacritics("你好")).toBe("你好");
    });

    it.each([
        { input: "👨‍👩‍👧", expected: "👨\u200d👩\u200d👧" },
        { input: "e\u0301", expected: "e" },
        { input: "e\u0301\r\n", expected: "e\r\n" },
        { input: "\uD800", expected: "\uD800" },
        { input: "مرحبا", expected: "مرحبا" },
        { input: "Đông ı", expected: "Dong i" },
        { input: "Ħal Ŧŧ ħ", expected: "Hal Tt h" },
        { input: "Ŋŋ", expected: "NGng" },
        { input: "नमस्ते", expected: "नमस्ते" },
        { input: "한국", expected: "한국" },
        { input: "がぎ", expected: "がぎ" },
        { input: "❤\ufe0f", expected: "❤\ufe0f" },
        { input: "שָׁלוֹם", expected: "שָׁלוֹם" },
        { input: "مُحَمَّد", expected: "مُحَمَّد" },
        { input: "Йод и ёлка", expected: "Йод и ёлка" },
        { input: "и\u0306 ά", expected: "и\u0306 ά" },
        { input: "e\u0301\u0323x\u030a Ångström", expected: "ex Angstrom" },
        { input: "ǿǽǣǾ", expected: "oaeaeO" },
        {
            input: "a\u0301\u0301\u0301\u0301\u0301\u0301\u0301\u0301\u0301\u0301\u0301\u0301\u0301\u0301\u0301\u0301\u0301\u0301\u0301\u0301\u0301\u0301\u0301\u0301\u0301\u0301\u0301\u0301\u0301\u0301\u0301\u0301\u0301\u0301\u0301\u0301\u0301\u0301\u0301\u0301b",
            expected: "ab",
        },
    ])("returns the exact result for a case", ({ input, expected }) => {
        expect(removeDiacritics(input)).toBe(expected);
    });

    it("does not change the input", () => {
        const text = "Café";
        removeDiacritics(text);
        expect(text).toBe("Café");
    });

    it("finishes a long run of marks quickly", () => {
        const start = performance.now();
        expect(removeDiacritics("a" + "\u0301".repeat(100_000))).toBe("a");
        expect(performance.now() - start).toBeLessThan(3000);
    });

    it("reads a run of millions of combining marks", () => {
        expect(removeDiacritics(`a${"\u0301".repeat(15_000_000)}`)).toBe("a");
    });
});
