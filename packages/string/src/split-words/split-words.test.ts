import { describe, expect, it } from "vitest";
import { splitWords } from "./split-words.js";

describe("splitWords", () => {
    it("matches every example", () => {
        expect(splitWords("fooBar")).toEqual(["foo", "Bar"]);
        expect(splitWords("XMLHttpRequest")).toEqual([
            "XML",
            "Http",
            "Request",
        ]);
        expect(
            splitWords({ text: "V1.2", mergeAmbiguousCharacters: true }),
        ).toEqual(["V1", "2"]);
    });

    it("splits the documented cases", () => {
        expect(splitWords("")).toEqual([]);
        expect(splitWords("userID")).toEqual(["user", "ID"]);
        expect(splitWords("__typename")).toEqual(["typename"]);
        expect(splitWords("version2Beta")).toEqual(["version", "2", "Beta"]);
        expect(splitWords("v1.2")).toEqual(["v", "1", "2"]);
        expect(
            splitWords({
                text: "version2Beta",
                mergeAmbiguousCharacters: true,
            }),
        ).toEqual(["version2", "Beta"]);
        expect(splitWords("你好")).toEqual(["你好"]);
        expect(splitWords("foo😀bar")).toEqual(["foo", "😀", "bar"]);
        expect(splitWords("it's")).toEqual(["its"]);
        expect(splitWords("a+b")).toEqual(["a", "b"]);
    });

    it("keeps emoji, combining marks, \\r\\n and lone surrogates", () => {
        expect(splitWords("👨‍👩‍👧")).toEqual(["👨‍👩‍👧"]);
        expect(splitWords("e\u0301")).toEqual(["e\u0301"]);
        expect(splitWords("foo\r\nbar")).toEqual(["foo", "bar"]);
        expect(splitWords("\uD800a")).toEqual(["\uD800", "a"]);
        expect(splitWords("مرحبا")).toEqual(["مرحبا"]);
    });

    it("returns a new array and does not change a frozen arguments object", () => {
        const input = Object.freeze({
            text: "foo bar",
            mergeAmbiguousCharacters: false,
        });
        const words = splitWords(input);

        expect(words).toEqual(["foo", "bar"]);
        words.push("extra");
        expect(splitWords(input)).toEqual(["foo", "bar"]);
        expect(input).toEqual({
            text: "foo bar",
            mergeAmbiguousCharacters: false,
        });
    });

    it("finishes a long hostile input quickly", () => {
        const hostile = "a-".repeat(50_000);
        const started = Date.now();
        expect(splitWords(hostile).length).toBe(50_000);
        expect(Date.now() - started).toBeLessThan(3000);
    });
});

describe("splitWords with symbols", () => {
    it.each([
        ["Windows® 11", ["Windows", "11"]],
        ["Coca-Cola© Zero™", ["Coca", "Cola", "Zero"]],
        ["Really⁉ no‼ A↔B ✔︎ ok", ["Really", "no", "A", "B", "ok"]],
        ["a©️b ✅ 👍🏽 🇮🇳 ☝🏽 1️⃣", ["a", "©️", "b", "✅", "👍🏽", "🇮🇳", "☝🏽", "1️⃣"]],
    ])("splits %j", (text, words) => {
        expect(splitWords(text)).toEqual(words);
    });

    it("reads one grapheme of millions of joiners", () => {
        expect(splitWords("\u200d".repeat(6_000_000))).toEqual([]);
    });

    it("starts afresh after an emoji and after an apostrophe", () => {
        expect(splitWords("foo😀Bar")).toEqual(["foo", "😀", "Bar"]);
        expect(splitWords("it'sFoo")).toEqual(["its", "Foo"]);
    });
});
