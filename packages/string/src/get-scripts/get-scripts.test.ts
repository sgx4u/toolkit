import { describe, expect, it } from "vitest";
import { getScripts } from "./get-scripts.js";

describe("getScripts", () => {
    it.each([
        ["Hello, мир", ["Cyrillic", "Latin"]],
        ["café e\u0301", ["Latin"]],
        ["ねガ", ["Hiragana", "Katakana"]],
        ["ᎠΩ", ["Cherokee", "Greek"]],
        ["col·lecció", ["Latin"]],
        ["123 ! 😀", []],
        ["١٢٣", ["Arabic"]],
        ["", []],
        ["\uD800", []],
    ])("lists the scripts of %j", (text, expected) => {
        expect(getScripts(text)).toEqual(expected);
    });
});
