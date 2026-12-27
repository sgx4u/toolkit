import { describe, expect, it } from "vitest";
import { isLetterText, readLetterLocale } from "./letter-script.util.js";

describe("readLetterLocale", () => {
    it("reads ascii, a language, and a malformed tag", () => {
        expect(readLetterLocale("ascii")).toEqual({ kind: "ascii" });
        expect(readLetterLocale("ASCII")).toEqual({ kind: "ascii" });
        expect(readLetterLocale("ru")).toEqual({
            kind: "script",
            language: "ru",
        });
        expect(readLetterLocale("en_US")).toEqual({ kind: "any" });
        expect(readLetterLocale(undefined)).toEqual({ kind: "any" });
        expect(readLetterLocale([])).toEqual({ kind: "any" });
    });
});

describe("isLetterText", () => {
    it("checks letters of any script, ascii, and a language", () => {
        expect(isLetterText("Héllo", { kind: "any" }, false)).toBe(true);
        expect(isLetterText("", { kind: "any" }, false)).toBe(false);
        expect(isLetterText("abc", { kind: "ascii" }, false)).toBe(true);
        expect(isLetterText("ä", { kind: "ascii" }, false)).toBe(false);
        expect(isLetterText("abc123", { kind: "ascii" }, true)).toBe(true);
        expect(
            isLetterText("Привет", { kind: "script", language: "ru" }, false),
        ).toBe(true);
        expect(
            isLetterText("Hello", { kind: "script", language: "ru" }, false),
        ).toBe(false);
        expect(
            isLetterText("α", { kind: "script", language: "zz" }, false),
        ).toBe(true);
        expect(isLetterText("\u0301", { kind: "any" }, false)).toBe(false);
        expect(isLetterText("e\u0301", { kind: "any" }, false)).toBe(true);
    });
});
