import { describe, expect, it } from "vitest";

import { trimRange, createChunk } from "./range.util.js";

describe("trimRange", () => {
    it("keeps a span with no whitespace around it", () => {
        expect(trimRange("hello", { start: 0, end: 5 })).toEqual({
            start: 0,
            end: 5,
        });
    });

    it("removes trailing spaces and line breaks", () => {
        expect(trimRange("hello  \n\n", { start: 0, end: 9 })).toEqual({
            start: 0,
            end: 5,
        });
    });

    it("removes leading blank lines and keeps the indent of the first line with text", () => {
        expect(trimRange("\n\n  a b \n", { start: 0, end: 9 })).toEqual({
            start: 2,
            end: 7,
        });
    });

    it("keeps the indent when the span has no blank line before it", () => {
        expect(trimRange("    code", { start: 0, end: 8 })).toEqual({
            start: 0,
            end: 8,
        });
    });

    it("gives offsets of the whole text for a span inside a longer text", () => {
        const text = "xx\n\n  a b \nyy";

        expect(trimRange(text, { start: 2, end: 11 })).toEqual({
            start: 4,
            end: 9,
        });
    });

    it("keeps the start of a span that starts in the middle of a line", () => {
        expect(trimRange("abc def ghi", { start: 4, end: 11 })).toEqual({
            start: 4,
            end: 11,
        });
        expect(trimRange("abc\n  def\n", { start: 1, end: 10 })).toEqual({
            start: 1,
            end: 9,
        });
    });

    it("gives an empty result at start for a span of only whitespace", () => {
        expect(trimRange("ab   \n  cd", { start: 2, end: 8 })).toEqual({
            start: 2,
            end: 2,
        });
    });

    it("gives an empty result for an empty span", () => {
        expect(trimRange("abc", { start: 3, end: 3 })).toEqual({
            start: 3,
            end: 3,
        });
        expect(trimRange("", { start: 0, end: 0 })).toEqual({
            start: 0,
            end: 0,
        });
    });
});

describe("createChunk", () => {
    it("trims the span and counts the text", () => {
        expect(
            createChunk("\n\n ab \n", (text) => text.length, {
                start: 0,
                end: 7,
            }),
        ).toEqual({ text: " ab", start: 2, end: 5, tokenCount: 3 });
    });
});

describe("trimRange with lone \\r line breaks", () => {
    it("drops the blank lines at the start", () => {
        expect(trimRange("\r\r  a", { start: 0, end: 5 })).toEqual({
            start: 2,
            end: 5,
        });
    });
});
