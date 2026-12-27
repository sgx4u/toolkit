import { describe, expect, it } from "vitest";
import { highlightMatches } from "./highlight-matches.js";

describe("highlightMatches", () => {
    it("escapes HTML and wraps non-overlapping matches", () => {
        expect(highlightMatches({ text: "Hello", query: "ell" })).toBe(
            "H<mark>ell</mark>o",
        );
        expect(highlightMatches({ text: "<b>", query: "b" })).toBe(
            "&lt;<mark>b</mark>&gt;",
        );
        expect(highlightMatches({ text: "Hello", query: "h" })).toBe(
            "<mark>H</mark>ello",
        );
        expect(
            highlightMatches({
                text: "Hello",
                query: "h",
                ignoreCase: false,
            }),
        ).toBe("Hello");
        expect(highlightMatches({ text: "a & b", query: "" })).toBe(
            "a &amp; b",
        );
        expect(highlightMatches({ text: "aaa", query: "aa" })).toBe(
            "<mark>aa</mark>a",
        );
        expect(highlightMatches("a<b")).toBe("a&lt;b");
        expect(
            highlightMatches({
                text: `"x" & 'y'`,
                query: "",
            }),
        ).toBe("&quot;x&quot; &amp; &#39;y&#39;");
    });

    it.each([
        { text: "", expected: "" },
        { text: "👨‍👩‍👧", expected: "👨‍👩‍👧" },
        { text: "e\u0301", expected: "e\u0301" },
        { text: "مرحبا", expected: "مرحبا" },
        { text: "你好", expected: "你好" },
    ])("escapes $text when the query is missing", ({ text, expected }) => {
        expect(highlightMatches({ text, query: "ell" })).toBe(expected);
    });

    it("escapes the text when no query is given", () => {
        expect(highlightMatches({ text: "a<b" })).toBe("a&lt;b");
    });

    it("leaves markup alone when escaping is off", () => {
        expect(
            highlightMatches({
                text: "a<b c",
                query: "c",
                escapeValue: false,
            }),
        ).toBe("a<b <mark>c</mark>");
    });

    it("uses a custom prefix and suffix", () => {
        expect(
            highlightMatches({
                text: "Hello",
                query: "ell",
                prefix: "[",
                suffix: "]",
                escapeValue: false,
            }),
        ).toBe("H[ell]o");
    });

    it.each([
        {
            input: { text: "ΟΔΟΣ οδος", query: "οδοσ" },
            expected: "<mark>ΟΔΟΣ</mark> <mark>οδος</mark>",
        },
        {
            input: { text: "İİa A", query: "a", locale: "en" },
            expected: "İİ<mark>a</mark> <mark>A</mark>",
        },
        {
            input: { text: "ILIK", query: "ılık", locale: "tr" },
            expected: "<mark>ILIK</mark>",
        },
        {
            input: { text: "ILIK", query: "ılık", locale: "en" },
            expected: "ILIK",
        },
    ])("handles $input.text", ({ input, expected }) => {
        expect(highlightMatches(input)).toBe(expected);
    });

    it("ignores a malformed locale", () => {
        expect(
            highlightMatches({
                text: "Hello",
                query: "ELL",
                locale: "en_US",
            }),
        ).toBe("H<mark>ell</mark>o");
    });

    it("does not split a character when the query is half of it", () => {
        expect(highlightMatches({ text: "😀", query: "\ud83d" })).toBe("😀");
    });

    it("accepts a query too long for a regular expression", () => {
        const query = "a".repeat(100_000);
        expect(highlightMatches({ text: query, query })).toBe(
            `<mark>${query}</mark>`,
        );
    });

    it("matches the characters of a regular expression as text", () => {
        expect(highlightMatches({ text: "a.b a+b", query: "a.b" })).toBe(
            "<mark>a.b</mark> a+b",
        );
    });

    it("skips a match inside a grapheme", () => {
        expect(
            highlightMatches({
                text: "e\u0301 e",
                query: "e",
                escapeValue: false,
            }),
        ).toBe("e\u0301 <mark>e</mark>");
    });

    it("does not change a frozen arguments object", () => {
        const input = Object.freeze({ text: "Hello", query: "ell" });
        expect(highlightMatches(input)).toBe("H<mark>ell</mark>o");
        expect(input).toEqual({ text: "Hello", query: "ell" });
    });

    it("finishes a long scan quickly", () => {
        const text = `${"a".repeat(100_000)}b`;
        const started = Date.now();
        expect(
            highlightMatches({
                text,
                query: "b",
                escapeValue: false,
            }),
        ).toBe(`${"a".repeat(100_000)}<mark>b</mark>`);
        expect(Date.now() - started).toBeLessThan(3000);
    });

    it("wraps a line feed inside a Windows line end", () => {
        expect(
            highlightMatches({
                text: "a\r\nb",
                query: "\n",
                escapeValue: false,
            }),
        ).toBe("a\r<mark>\n</mark>b");
    });
});

describe("highlightMatches with several queries", () => {
    it("marks every one, the longest at one place", () => {
        expect(
            highlightMatches({
                text: "cat <catalog>",
                query: ["cat", "catalog", ""],
            }),
        ).toBe("<mark>cat</mark> &lt;<mark>catalog</mark>&gt;");
        expect(highlightMatches({ text: "a<b", query: [] })).toBe("a&lt;b");
    });
});
