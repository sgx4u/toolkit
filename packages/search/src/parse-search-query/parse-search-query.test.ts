import { describe, expect, it } from "vitest";
import { parseSearchQuery } from "./parse-search-query.js";

describe("parseSearchQuery", () => {
    it("reads words, exclusions, phrases and fields", () => {
        expect(parseSearchQuery('cat -dog "exact phrase"')).toEqual([
            { text: "cat", isPhrase: false, isExcluded: false },
            { text: "dog", isPhrase: false, isExcluded: true },
            { text: "exact phrase", isPhrase: true, isExcluded: false },
        ]);
        expect(parseSearchQuery('-"a phrase" -title:hello')).toEqual([
            { text: "a phrase", isPhrase: true, isExcluded: true },
            {
                text: "hello",
                isPhrase: false,
                isExcluded: true,
                field: "title",
            },
        ]);
        expect(parseSearchQuery('field:"two words"')).toEqual([
            {
                text: "two words",
                isPhrase: true,
                isExcluded: false,
                field: "field",
            },
        ]);
    });

    it("keeps URLs, times and a lone hyphen or colon as words", () => {
        expect(parseSearchQuery("http://x 10:30 - :")).toEqual([
            { text: "http://x", isPhrase: false, isExcluded: false },
            { text: "10:30", isPhrase: false, isExcluded: false },
            { text: "-", isPhrase: false, isExcluded: false },
            { text: ":", isPhrase: false, isExcluded: false },
        ]);
    });

    it("reads a name of ASCII letters only as a field without a list", () => {
        expect(parseSearchQuery("größe:xl")).toStrictEqual([
            { text: "größe:xl", isPhrase: false, isExcluded: false },
        ]);
    });

    it("honours fields, unclosed quotes and curly quotes", () => {
        expect(
            parseSearchQuery({
                text: "Title:Hello author:Ada",
                fields: ["title"],
            }),
        ).toEqual([
            {
                text: "Hello",
                isPhrase: false,
                isExcluded: false,
                field: "title",
            },
            { text: "author:Ada", isPhrase: false, isExcluded: false },
        ]);
        expect(parseSearchQuery('"unclosed')).toEqual([
            { text: "unclosed", isPhrase: true, isExcluded: false },
        ]);
        expect(parseSearchQuery("\u201Ccurly phrase\u201D")).toEqual([
            { text: "curly phrase", isPhrase: true, isExcluded: false },
        ]);
    });

    it("treats AND and OR as words and returns [] for empty text", () => {
        expect(parseSearchQuery("cats AND dogs")).toEqual([
            { text: "cats", isPhrase: false, isExcluded: false },
            { text: "AND", isPhrase: false, isExcluded: false },
            { text: "dogs", isPhrase: false, isExcluded: false },
        ]);
        expect(parseSearchQuery("")).toEqual([]);
        expect(parseSearchQuery("   ")).toEqual([]);
    });

    it("keeps an apostrophe in a word and reads any double quote", () => {
        const words = (text: string): string[] =>
            parseSearchQuery(text).map((term) => term.text);
        expect(words("\u201990s music")).toEqual(["\u201990s", "music"]);
        expect(words('\u201Cone two" three')).toEqual(["one two", "three"]);
        expect(words('6" pipe')).toEqual(['6"', "pipe"]);
    });

    it("separates terms at any white space and leaves out an empty phrase", () => {
        expect(
            parseSearchQuery("a\u00A0b\u3000c").map((term) => term.text),
        ).toEqual(["a", "b", "c"]);
        expect(parseSearchQuery('"" -"" title:""')).toEqual([]);
        expect(parseSearchQuery('-"')).toEqual([]);
    });

    it("reads listed names of any letters and keeps an unlisted one whole", () => {
        expect(
            parseSearchQuery({
                text: 'GRÖSSE:xl -author:"Ada L" url:http://x',
                fields: ["größe", "grösse", "url"],
            }),
        ).toEqual([
            { text: "xl", isPhrase: false, isExcluded: false, field: "grösse" },
            { text: 'author:"Ada L"', isPhrase: false, isExcluded: true },
            {
                text: "http://x",
                isPhrase: false,
                isExcluded: false,
                field: "url",
            },
        ]);
    });
});

describe("parseSearchQuery empty phrases", () => {
    it.each(['""', '" "', '-"  "', '"\u00AD"', 'label:" "'])(
        "leaves out %s",
        (text) => {
            expect(parseSearchQuery(text)).toEqual([]);
        },
    );
});

describe("parseSearchQuery invisible characters", () => {
    it("does not end a word at one, and reads a field name without", () => {
        expect(
            parseSearchQuery("\uFEFF-ex\uFEFFample au\u00ADthor:ann \u2060"),
        ).toEqual([
            { text: "ex\uFEFFample", isPhrase: false, isExcluded: true },
            {
                text: "ann",
                isPhrase: false,
                isExcluded: false,
                field: "author",
            },
        ]);
    });

    it.each(["\u00AD", "\u200C", "\u200D", "\u2060", "\uFEFF"])(
        "skips %j before a term",
        (invisible) => {
            expect(parseSearchQuery(`${invisible}-dog`)).toEqual([
                { text: "dog", isPhrase: false, isExcluded: true },
            ]);
        },
    );

    it("keeps the curly-quoted value of an unlisted name in the word", () => {
        expect(
            parseSearchQuery({ text: "author:“Ada L” x", fields: [] }).map(
                (term) => term.text,
            ),
        ).toEqual(["author:“Ada L”", "x"]);
    });

    it("reads low quotes as quotes", () => {
        expect(parseSearchQuery("-„help wanted“ label:„two words“")).toEqual([
            { text: "help wanted", isPhrase: true, isExcluded: true },
            {
                text: "two words",
                isPhrase: true,
                isExcluded: false,
                field: "label",
            },
        ]);
    });
});
