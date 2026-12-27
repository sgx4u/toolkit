import { describe, expect, it } from "vitest";
import {
    findMatchIndex,
    findUnits,
    foldSearchText,
    windowMatches,
} from "./search.util.js";

describe("foldSearchText", () => {
    it("returns the text when case is kept", () => {
        expect(foldSearchText("Hello", false, undefined)).toBe("Hello");
    });

    it("folds case without a locale and keeps length", () => {
        expect(foldSearchText("Hello", true, undefined)).toBe("hello");
        expect(foldSearchText("İ", true, undefined)).toBe("İ");
        expect(foldSearchText("ΟΔΟΣ", true, undefined)).toBe("οδοσ");
    });

    it("folds with a locale", () => {
        expect(foldSearchText("I", true, ["tr"])).toBe("ı");
        expect(foldSearchText("I", true, ["en"])).toBe("i");
    });
});

describe("windowMatches", () => {
    it("compares a window of units", () => {
        expect(windowMatches(["a", "b", "c"], 1, ["b", "c"])).toBe(true);
        expect(windowMatches(["a", "b", "c"], 1, ["b", "x"])).toBe(false);
    });
});

describe("findUnits", () => {
    it("finds a unit sequence from an index", () => {
        expect(findUnits(["a", "b", "a", "b"], ["a", "b"], 1)).toBe(2);
        expect(findUnits(["a", "b"], ["x"], 0)).toBe(-1);
        expect(findUnits(["a", "a", "a"], ["a", "a"], 0)).toBe(0);
    });
});

describe("findMatchIndex", () => {
    it("finds the first and last match", () => {
        expect(
            findMatchIndex({
                text: "ababa",
                search: "ba",
                fromIndex: undefined,
                unit: "grapheme",
                ignoreCase: false,
                locale: undefined,
                last: false,
            }),
        ).toBe(1);
        expect(
            findMatchIndex({
                text: "ababa",
                search: "ba",
                fromIndex: undefined,
                unit: "grapheme",
                ignoreCase: false,
                locale: undefined,
                last: true,
            }),
        ).toBe(3);
        expect(
            findMatchIndex({
                text: "hello",
                search: "",
                fromIndex: 9,
                unit: "grapheme",
                ignoreCase: false,
                locale: undefined,
                last: false,
            }),
        ).toBe(5);
        expect(
            findMatchIndex({
                text: "ab",
                search: "abc",
                fromIndex: undefined,
                unit: "grapheme",
                ignoreCase: false,
                locale: undefined,
                last: true,
            }),
        ).toBe(-1);
    });
});
