import { describe, expect, it } from "vitest";
import {
    createBoundaryTest,
    endsWithWhole,
    findWholeGraphemeMatch,
    replaceWholeGraphemeMatches,
    startsWithWhole,
} from "./grapheme-match.util.js";

describe("createBoundaryTest", () => {
    it("treats the ends, ASCII joins and CRLF as boundaries", () => {
        const isBoundary = createBoundaryTest("ae\u0301\r\nb");
        expect(isBoundary(0)).toBe(true);
        expect(isBoundary(6)).toBe(true);
        expect(isBoundary(1)).toBe(true);
        expect(isBoundary(2)).toBe(false);
        expect(isBoundary(4)).toBe(true);
    });
});

describe("findWholeGraphemeMatch", () => {
    it("skips a match inside a grapheme", () => {
        const text = "e\u0301e";
        const isBoundary = createBoundaryTest(text);
        expect(
            findWholeGraphemeMatch({
                haystack: text,
                search: "e",
                fromIndex: 0,
                fromEnd: false,
                isBoundary,
            }),
        ).toBe(2);
        expect(
            findWholeGraphemeMatch({
                haystack: text,
                search: "e",
                fromIndex: text.length,
                fromEnd: true,
                isBoundary,
            }),
        ).toBe(2);
        expect(
            findWholeGraphemeMatch({
                haystack: "e\u0301",
                search: "e",
                fromIndex: 2,
                fromEnd: true,
                isBoundary: createBoundaryTest("e\u0301"),
            }),
        ).toBe(-1);
        expect(
            findWholeGraphemeMatch({
                haystack: "abc",
                search: "z",
                fromIndex: 0,
                fromEnd: false,
                isBoundary: createBoundaryTest("abc"),
            }),
        ).toBe(-1);
    });
});

describe("startsWithWhole and endsWithWhole", () => {
    it("requires a whole grapheme affix", () => {
        expect(startsWithWhole("e\u0301t", "e")).toBe(false);
        expect(startsWithWhole("hello", "he")).toBe(true);
        expect(endsWithWhole("te\u0301", "\u0301")).toBe(false);
        expect(endsWithWhole("hello", "lo")).toBe(true);
    });
});

describe("replaceWholeGraphemeMatches", () => {
    it("replaces whole matches only", () => {
        expect(replaceWholeGraphemeMatches("e\u0301 e", "e", "x")).toBe(
            "e\u0301 x",
        );
        expect(replaceWholeGraphemeMatches("aaa", "aa", "x")).toBe("xa");
    });
});
