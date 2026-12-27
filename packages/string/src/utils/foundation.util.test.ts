import { describe, expect, it } from "vitest";
import { readTextArguments, readTextsArguments } from "./arguments.util.js";
import { toCount, toIndex } from "./count.util.js";
import { readLocale, toLowerCaseIn, toUpperCaseIn } from "./locale.util.js";
import { getSegmenter } from "./segmenter.util.js";
import { countUnits, splitIntoUnits } from "./units.util.js";

describe("arguments", () => {
    it("reads the bare form and the object form", () => {
        expect(readTextArguments("a")).toEqual({ text: "a" });
        const input = { text: "a", extra: 1 };
        expect(readTextArguments(input)).toBe(input);
        expect(readTextsArguments(["a"])).toEqual({ texts: ["a"] });
        const list = { texts: ["a"] };
        expect(readTextsArguments(list)).toBe(list);
    });
});

describe("counts", () => {
    it("clamps a count", () => {
        expect(toCount(2.9)).toBe(2);
        expect(toCount(-1)).toBe(0);
        expect(toCount(Number.NaN)).toBe(0);
        expect(toCount(Number.POSITIVE_INFINITY, 5)).toBe(5);
        expect(toCount(Number.POSITIVE_INFINITY)).toBe(Number.MAX_SAFE_INTEGER);
    });

    it("reads an index like slice", () => {
        expect(toIndex(-1, 5)).toBe(4);
        expect(toIndex(-9, 5)).toBe(0);
        expect(toIndex(9, 5)).toBe(5);
        expect(toIndex(2.7, 5)).toBe(2);
        expect(toIndex(Number.NaN, 5)).toBe(0);
    });
});

describe("locale", () => {
    it("reads a tag and refuses a malformed one", () => {
        expect(readLocale("tr")).toEqual(["tr"]);
        expect(readLocale(["en-gb", "fr"])).toEqual(["en-GB", "fr"]);
        expect(readLocale("en_US")).toBeUndefined();
        expect(readLocale([])).toBeUndefined();
        expect(readLocale(undefined)).toBeUndefined();
    });

    it("maps case with and without a locale", () => {
        expect(toLowerCaseIn("I", undefined)).toBe("i");
        expect(toLowerCaseIn("I", ["tr"])).toBe("ı");
        expect(toUpperCaseIn("i", undefined)).toBe("I");
        expect(toUpperCaseIn("i", ["tr"])).toBe("İ");
    });
});

describe("segmenter", () => {
    it("reuses a segmenter and drops the oldest past the limit", () => {
        const first = getSegmenter("word", ["en"]);
        expect(getSegmenter("word", ["en"])).toBe(first);
        expect(getSegmenter("word")).toBe(first);
        for (let index = 0; index < 40; index += 1) {
            getSegmenter("word", [
                `en-u-nu-${index % 2 === 0 ? "latn" : "arab"}-x-${String(index)}`,
            ]);
        }
        expect(getSegmenter("word", ["en"])).not.toBe(first);
    });
});

describe("units", () => {
    it("splits in each unit", () => {
        expect(splitIntoUnits("abc")).toEqual(["a", "b", "c"]);
        expect(splitIntoUnits("e\u0301a")).toEqual(["e\u0301", "a"]);
        expect(splitIntoUnits("e\u0301a", "codePoint")).toEqual([
            "e",
            "\u0301",
            "a",
        ]);
        expect(splitIntoUnits("😀", "codeUnit")).toEqual(["\uD83D", "\uDE00"]);
        expect(splitIntoUnits("a\r\nb")).toEqual(["a", "\r\n", "b"]);
        expect(splitIntoUnits("\uD800a")).toEqual(["\uD800", "a"]);
        expect(splitIntoUnits("")).toEqual([]);
    });

    it("reads at most the maximum count", () => {
        const texts = ["", "abc", "a\u0301b", "ab\u0301", "a\r\nb", "a😀b👨‍👩‍👧c"];
        for (const text of texts) {
            for (const unit of ["grapheme", "codePoint", "codeUnit"] as const) {
                const all = splitIntoUnits(text, unit);
                for (let count = 0; count <= all.length + 1; count += 1) {
                    expect(splitIntoUnits(text, unit, count)).toEqual(
                        all.slice(0, count),
                    );
                }
            }
        }
    });

    it("counts in each unit", () => {
        expect(countUnits("abc")).toBe(3);
        expect(countUnits("👨‍👩‍👧")).toBe(1);
        expect(countUnits("👨‍👩‍👧", "codePoint")).toBe(5);
        expect(countUnits("👨‍👩‍👧", "codeUnit")).toBe(8);
        expect(countUnits("a\r\nb")).toBe(3);
    });
});
