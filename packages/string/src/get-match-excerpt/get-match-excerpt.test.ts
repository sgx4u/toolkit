import { describe, expect, it } from "vitest";
import { getStringLength } from "../get-string-length/get-string-length.js";
import { getMatchExcerpt } from "./get-match-excerpt.js";

const text = "The quick brown fox jumps over the lazy dog";

describe("getMatchExcerpt", () => {
    it.each([
        ["fox", 20, "…brown fox jumps…"],
        ["quick", 20, "The quick brown fox…"],
        ["dog", 20, "…over the lazy dog"],
        ["cat", 20, "The quick brown fox…"],
        ["", 20, "The quick brown fox…"],
        ["fox", 100, text],
        ["fox", 2, "T…"],
        ["fox", 0, ""],
        ["fox", Number.NaN, ""],
    ])("finds %j within %s", (query, maximumLength, expected) => {
        expect(getMatchExcerpt({ text, query, maximumLength })).toBe(expected);
    });

    it("takes the part with the most matches", () => {
        const long = `cat ${"x ".repeat(40)}cat and dog ${"y ".repeat(40)}`;

        expect(
            getMatchExcerpt({
                text: long,
                query: ["cat", "dog"],
                maximumLength: 24,
                omission: "...",
            }),
        ).toBe("...x cat and dog y y...");
    });

    it("cuts inside text without spaces and inside a long match", () => {
        expect(
            getMatchExcerpt({
                text: "这是一个很长的句子里面有苹果还有很多别的东西",
                query: "苹果",
                maximumLength: 10,
            }),
        ).toBe("…里面有苹果还有很…");
        expect(
            getMatchExcerpt({
                text: `a ${"b".repeat(30)} c`,
                query: "b".repeat(30),
                maximumLength: 10,
            }),
        ).toBe(`…${"b".repeat(8)}…`);
    });

    it("counts graphemes and follows ignoreCase", () => {
        const family = "👨‍👩‍👧 ".repeat(30);
        const excerpt = getMatchExcerpt({
            text: `${family}Fox ${family}`,
            query: "fox",
            maximumLength: 12,
        });

        expect(excerpt).toContain("Fox");
        expect(getStringLength(excerpt)).toBeLessThanOrEqual(12);
        expect(
            getMatchExcerpt({
                text,
                query: "FOX",
                maximumLength: 20,
                ignoreCase: false,
            }),
        ).toBe("The quick brown fox…");
    });

    it("handles matches inside one line break at the end", () => {
        expect(
            getMatchExcerpt({
                text: `${"a ".repeat(20)}\r\n`,
                query: ["\r", "\n"],
                maximumLength: 10,
            }),
        ).toBe("\u2026a a a a \r\n");
    });

    it("does not cut at a no-break space", () => {
        const text = "one two 10\u00a0000 km away from here";

        expect(getMatchExcerpt({ text, query: "km", maximumLength: 16 })).toBe(
            "…km away…",
        );
    });
});
