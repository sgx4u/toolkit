import { describe, expect, it } from "vitest";
import { splitIntoWords } from "./words.util.js";

describe("splitIntoWords", () => {
    it("splits camel case, acronyms, digits and separators", () => {
        expect(splitIntoWords("")).toEqual([]);
        expect(splitIntoWords("fooBar")).toEqual(["foo", "Bar"]);
        expect(splitIntoWords("XMLHttpRequest")).toEqual([
            "XML",
            "Http",
            "Request",
        ]);
        expect(splitIntoWords("userID")).toEqual(["user", "ID"]);
        expect(splitIntoWords("__typename")).toEqual(["typename"]);
        expect(splitIntoWords("version2Beta")).toEqual([
            "version",
            "2",
            "Beta",
        ]);
        expect(splitIntoWords("v1.2")).toEqual(["v", "1", "2"]);
        expect(splitIntoWords("don't")).toEqual(["dont"]);
        expect(splitIntoWords("don't", { keepApostrophes: true })).toEqual([
            "don't",
        ]);
        expect(splitIntoWords("foo😀bar")).toEqual(["foo", "😀", "bar"]);
        expect(splitIntoWords("你好")).toEqual(["你好"]);
    });

    it("merges letters and digits when asked", () => {
        expect(
            splitIntoWords("V1.2", { mergeAmbiguousCharacters: true }),
        ).toEqual(["V1", "2"]);
        expect(
            splitIntoWords("version2Beta", { mergeAmbiguousCharacters: true }),
        ).toEqual(["version2", "Beta"]);
        expect(
            splitIntoWords("1-A", { mergeAmbiguousCharacters: true }),
        ).toEqual(["1", "A"]);
        expect(
            splitIntoWords("foo-bar", { mergeAmbiguousCharacters: true }),
        ).toEqual(["foo", "bar"]);
        expect(
            splitIntoWords("-a", { mergeAmbiguousCharacters: true }),
        ).toEqual(["a"]);
        expect(
            splitIntoWords("a-", { mergeAmbiguousCharacters: true }),
        ).toEqual(["a"]);
        expect(
            splitIntoWords("V1...2 a--b 3 c", {
                mergeAmbiguousCharacters: true,
            }),
        ).toEqual(["V1", "2a", "b3c"]);
        expect(
            splitIntoWords("Room 1, 2024-01-05", {
                mergeAmbiguousCharacters: true,
            }),
        ).toEqual(["Room1", "2024", "01", "05"]);
    });

    it("keeps combining marks, emoji and \\r\\n as units", () => {
        expect(splitIntoWords("e\u0301")).toEqual(["e\u0301"]);
        expect(splitIntoWords("👨‍👩‍👧")).toEqual(["👨‍👩‍👧"]);
        expect(splitIntoWords("a\r\nb")).toEqual(["a", "b"]);
        expect(splitIntoWords("\uD800a")).toEqual(["\uD800", "a"]);
        expect(splitIntoWords("日本a")).toEqual(["日本", "a"]);
        expect(splitIntoWords("a日本")).toEqual(["a", "日本"]);
        expect(splitIntoWords("\u01c5a")).toEqual(["\u01c5a"]);
        expect(splitIntoWords("v\u0661")).toEqual(["v", "\u0661"]);
        expect(splitIntoWords("a\u00a0b")).toEqual(["a", "b"]);
        expect(splitIntoWords("a\u2014b")).toEqual(["a", "b"]);
    });

    it("finishes a long hostile input quickly", () => {
        const hostile = `${"aA".repeat(40_000)}-${"-".repeat(20_000)}`;
        const started = Date.now();
        expect(splitIntoWords(hostile).length).toBeGreaterThan(0);
        expect(Date.now() - started).toBeLessThan(3000);
    });
});

describe("splitIntoWords apostrophe after a digit", () => {
    it("is kept only with keepApostrophes", () => {
        expect(splitIntoWords("90's", { keepApostrophes: true })).toEqual([
            "90's",
        ]);
        expect(splitIntoWords("90's")).toEqual(["90", "s"]);
    });
});

describe("splitIntoWords plural acronyms", () => {
    it.each([
        ["userIDs", ["user", "IDs"]],
        ["APIs", ["APIs"]],
        ["getURLsNow", ["get", "URLs", "Now"]],
        ["IDs and URLs", ["IDs", "and", "URLs"]],
        ["XMLsomething", ["XM", "Lsomething"]],
        ["isDone", ["is", "Done"]],
    ])("splits %s", (text, words) => {
        expect(splitIntoWords(text)).toEqual(words);
    });
});

describe("splitIntoWords with ignoreCapitals", () => {
    it.each([
        ["the iPhone", ["the", "iPhone"]],
        ["XMLHttp mp3Player", ["XMLHttp", "mp3Player"]],
        ["東京Tower", ["東京", "Tower"]],
    ])("splits %s at no capital", (text, words) => {
        expect(splitIntoWords(text, { ignoreCapitals: true })).toEqual(words);
    });
});
