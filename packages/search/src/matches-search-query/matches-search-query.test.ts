import { describe, expect, it } from "vitest";
import { parseSearchQuery } from "../parse-search-query/parse-search-query.js";
import { matchesSearchQuery } from "./matches-search-query.js";

const issue = {
    text: "Crash when saving a café menu",
    fields: {
        label: ["bug", "help wanted"],
        author: "Ann",
        is: "open",
        number: 412,
    },
};

/** Whether the issue passes the query. */
const passes = (query: string): boolean =>
    matchesSearchQuery({ terms: parseSearchQuery(query), ...issue });

describe("matchesSearchQuery", () => {
    it("needs every included term and no excluded one", () => {
        expect(passes('is:open label:"help wanted" -author:bob')).toBe(true);
        expect(passes("crash menu")).toBe(true);
        expect(passes("crash zebra")).toBe(false);
        expect(passes("crash -menu")).toBe(false);
        expect(passes("-author:ann")).toBe(false);
        expect(passes("number:412")).toBe(true);
    });

    it("matches whole words in a row, without case and accents", () => {
        expect(passes('"cafe MENU"')).toBe(true);
        expect(passes('"menu cafe"')).toBe(false);
        expect(passes("cras")).toBe(false);
        expect(passes('label:"bug help"')).toBe(false);
        expect(passes("LABEL:wanted")).toBe(true);
    });

    it("looks for a term with a field only there", () => {
        expect(passes("author:crash")).toBe(false);
        expect(passes("ann")).toBe(true);
        expect(passes("milestone:one")).toBe(false);
        expect(passes("-milestone:one")).toBe(true);
    });

    it("works with only text or only fields", () => {
        const terms = parseSearchQuery("alpha");
        expect(matchesSearchQuery({ terms, text: "Alpha one" })).toBe(true);
        expect(matchesSearchQuery({ terms, fields: { a: "alpha" } })).toBe(
            true,
        );
        expect(matchesSearchQuery({ terms })).toBe(false);
    });

    it("joins fields whose names differ only in case", () => {
        const terms = parseSearchQuery("tag:a tag:b");
        expect(
            matchesSearchQuery({ terms, fields: { tag: "a", Tag: "b" } }),
        ).toBe(true);
    });

    it("ignores a term without words and passes no terms", () => {
        expect(passes("- &")).toBe(true);
        expect(passes("")).toBe(true);
    });

    it("finds a part of a word in a script without spaces", () => {
        const terms = parseSearchQuery("京都");
        expect(matchesSearchQuery({ terms, text: "東京都庁" })).toBe(true);
    });

    it("ignores a term of an emoji", () => {
        expect(passes("crash \u2764\uFE0F")).toBe(true);
    });

    it.each([
        ["iphone", "新しいiPhoneを買う", true],
        ["excel", "使用Excel表格", true],
        ["3", "第3章", true],
        ["line", "ติดต่อLINEได้", true],
        ["phone", "新しいiPhoneを買う", false],
        ['"cat 東"', "cat 東京", true],
        ['"cat 東"', "bobcat 東京", false],
        ['"京 cat"', "東京 cats", false],
        ['"京 cat"', "東京 cat", true],
        ["abc", "ＡＢＣ", true],
    ])("applies %s to %s", (query, text, expected) => {
        expect(
            matchesSearchQuery({ terms: parseSearchQuery(query), text }),
        ).toBe(expected);
    });
});
