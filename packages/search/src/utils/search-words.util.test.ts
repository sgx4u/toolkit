import { describe, expect, it } from "vitest";
import {
    foldLetterForms,
    foldSearchText,
    isUnspacedWord,
    listSearchWords,
} from "./search-words.util.js";

describe("search words", () => {
    it("folds case, Latin accents, apostrophes and the final sigma", () => {
        expect(listSearchWords("O'Brien, Café-2")).toEqual([
            "obrien",
            "cafe",
            "2",
        ]);
        expect(listSearchWords("don\u2019t e\u0301 'x'")).toEqual([
            "dont",
            "e",
            "x",
        ]);
        expect(foldSearchText("ΟΔΟΣ")).toBe("οδοσ");
        expect(listSearchWords(" - ")).toEqual([]);
    });

    it("ends a word where a script without spaces meets another", () => {
        expect(listSearchWords("新しいiPhone13を")).toEqual([
            "新しい",
            "iphone13",
            "を",
        ]);
        expect(listSearchWords("ʼ aʼb ＡＢ１")).toEqual(["ab", "ab1"]);
        expect(isUnspacedWord("ʼ")).toBe(false);
    });

    it("keeps 30 marks in a row", () => {
        const mark = "\u0316";
        for (const count of [30, 31, 5000]) {
            expect(foldLetterForms(`x${mark.repeat(count)}y`)).toBe(
                `x${mark.repeat(30)}y`,
            );
        }
        expect(foldLetterForms(`x${mark.repeat(29)}y`)).toHaveLength(31);
    });

    it("reads full-width small letters as ordinary ones", () => {
        expect(foldLetterForms("\uFF41\uFF5A")).toBe("az");
    });

    it("knows a script without spaces", () => {
        expect(isUnspacedWord("カタカナ")).toBe(true);
        expect(isUnspacedWord("東京")).toBe(true);
        expect(isUnspacedWord("tokyo")).toBe(false);
    });
});
