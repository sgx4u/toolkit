import { describe, expect, it } from "vitest";
import { highlightMatches } from "../highlight-matches/highlight-matches.js";
import { splitByMatches } from "./split-by-matches.js";

describe("splitByMatches", () => {
    it("splits matches and joins back to the text", () => {
        const parts = splitByMatches({ text: "Hello", query: "ell" });
        expect(parts).toEqual([
            { text: "H", isMatch: false },
            { text: "ell", isMatch: true },
            { text: "o", isMatch: false },
        ]);
        expect(parts.map((part) => part.text).join("")).toBe("Hello");
    });

    it("prefers the longest query and never overlaps", () => {
        expect(
            splitByMatches({ text: "cat catalog", query: ["cat", "catalog"] }),
        ).toEqual([
            { text: "cat", isMatch: true },
            { text: " ", isMatch: false },
            { text: "catalog", isMatch: true },
        ]);
    });

    it("gives one unmatched part for an empty query and [] for empty text", () => {
        expect(splitByMatches({ text: "Hello", query: "" })).toEqual([
            { text: "Hello", isMatch: false },
        ]);
        expect(splitByMatches({ text: "", query: "a" })).toEqual([]);
        expect(splitByMatches({ text: "", query: "" })).toEqual([]);
    });

    it("matches the same spans highlightMatches wraps", () => {
        const text = "Hello HELLO";
        const parts = splitByMatches({ text, query: "hello" });
        const wrapped = highlightMatches({
            text,
            query: "hello",
            escapeValue: false,
        });
        expect(
            parts
                .map((part) =>
                    part.isMatch ? `<mark>${part.text}</mark>` : part.text,
                )
                .join(""),
        ).toBe(wrapped);
    });

    it("skips a match inside a grapheme and finds a line feed in CRLF", () => {
        expect(splitByMatches({ text: "e\u0301 e", query: "e" })).toEqual([
            { text: "e\u0301 ", isMatch: false },
            { text: "e", isMatch: true },
        ]);
        expect(splitByMatches({ text: "a\r\nb", query: "\n" })).toEqual([
            { text: "a\r", isMatch: false },
            { text: "\n", isMatch: true },
            { text: "b", isMatch: false },
        ]);
    });

    it("respects ignoreCase and locale", () => {
        expect(
            splitByMatches({
                text: "Hello",
                query: "h",
                ignoreCase: false,
            }),
        ).toEqual([{ text: "Hello", isMatch: false }]);
        expect(
            splitByMatches({
                text: "ILIK",
                query: "ılık",
                locale: "tr",
            }),
        ).toEqual([{ text: "ILIK", isMatch: true }]);
    });
});
