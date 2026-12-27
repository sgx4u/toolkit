import { describe, expect, it } from "vitest";
import { wrapText } from "./wrap-text.js";

describe("wrapText", () => {
    it("wraps on spaces", () => {
        expect(wrapText({ text: "hello world", maximumWidth: 8 })).toBe(
            "hello\nworld",
        );
        expect(wrapText({ text: "hi", maximumWidth: 10 })).toBe("hi");
        expect(wrapText({ text: "hello world", maximumWidth: 0 })).toBe(
            "h\ne\nl\nl\no\nw\no\nr\nl\nd",
        );
        expect(wrapText({ text: "ab cd", maximumWidth: Number.NaN })).toBe(
            "a\nb\nc\nd",
        );
        expect(wrapText({ text: "ab cd", maximumWidth: 2.9 })).toBe("ab\ncd");
        expect(wrapText({ text: "ab cd", maximumWidth: -1 })).toBe(
            "a\nb\nc\nd",
        );
    });

    it.each([
        { input: { text: "", maximumWidth: 8 }, expected: "" },
        {
            input: { text: "👨‍👩‍👧", maximumWidth: 8 },
            expected: "👨\u200d👩\u200d👧",
        },
        { input: { text: "e\u0301", maximumWidth: 8 }, expected: "e\u0301" },
        { input: { text: "مرحبا", maximumWidth: 8 }, expected: "مرحبا" },
        { input: { text: "你好", maximumWidth: 8 }, expected: "你好" },
        { input: { text: "\uD800", maximumWidth: 8 }, expected: "\uD800" },
    ])("returns the exact result for a unicode case", ({ input, expected }) => {
        expect(wrapText(input)).toBe(expected);
    });

    it.each([
        {
            text: "abc verylongword",
            maximumWidth: 5,
            expected: "abc\nveryl\nongwo\nrd",
        },
        {
            text: "verylongword abc",
            maximumWidth: 5,
            expected: "veryl\nongwo\nrd\nabc",
        },
        {
            text: "  verylongword",
            maximumWidth: 5,
            expected: "veryl\nongwo\nrd",
        },
        { text: "ab   cd", maximumWidth: 4, expected: "ab\ncd" },
    ])("wraps a long word case", ({ text, maximumWidth, expected }) => {
        expect(wrapText({ text, maximumWidth })).toBe(expected);
    });

    it("keeps a long word whole when breaking is off", () => {
        expect(
            wrapText({
                text: "abc verylongword",
                maximumWidth: 5,
                breakLongWords: false,
            }),
        ).toBe("abc\nverylongword");
        expect(
            wrapText({
                text: "supercalifragilistic",
                maximumWidth: 4,
                breakLongWords: false,
            }),
        ).toBe("supercalifragilistic");
    });

    it("wraps after CRLF line breaks and keeps the indent", () => {
        expect(
            wrapText({
                text: "hello world\r\nnext",
                maximumWidth: 5,
                indent: " ",
                breakLongWords: true,
            }),
        ).toBe(" hell\n o\n worl\n d\n next");
    });

    it("gives each line one column when the indent takes the whole width", () => {
        expect(
            wrapText({ text: "ab cd", maximumWidth: 3, indent: "    " }),
        ).toBe("    a\n    b\n    c\n    d");
    });

    it.each([
        {
            input: { text: "10\u00a0km on", maximumWidth: 5 },
            expected: "10\u00a0km\non",
        },
        {
            input: { text: "ab \u00a0cd", maximumWidth: 3 },
            expected: "ab\n\u00a0cd",
        },
        {
            input: { text: "ab\u3000cd", maximumWidth: 4 },
            expected: "ab\ncd",
        },
        { input: { text: "     ab  ", maximumWidth: 2 }, expected: "ab" },
    ])("handles whitespace", ({ input, expected }) => {
        expect(wrapText(input)).toBe(expected);
    });

    const red = "\u001B[31m";
    const reset = "\u001B[0m";

    it("gives escapes no width", () => {
        expect(
            wrapText({
                text: `${red}hello${reset} world`,
                maximumWidth: 5,
            }),
        ).toBe(`${red}hello${reset}\nworld`);
        expect(wrapText({ text: `${red}ab${reset}`, maximumWidth: 2 })).toBe(
            `${red}ab${reset}`,
        );
    });

    it("never splits or breaks inside an escape", () => {
        const link = "\u001B]8;;http://x.test/a b\u0007";
        expect(
            wrapText({
                text: `${link}go there${link}`,
                maximumWidth: 5,
            }),
        ).toBe(`${link}go\nthere${link}`);
        expect(wrapText({ text: "a\u001B[1 qb c", maximumWidth: 3 })).toBe(
            "a\u001B[1 qb\nc",
        );
    });

    it("keeps whitespace runs and words whole around escapes", () => {
        expect(wrapText({ text: `ab${reset}cd ef`, maximumWidth: 4 })).toBe(
            `ab${reset}cd\nef`,
        );
        expect(wrapText({ text: `a ${reset} b`, maximumWidth: 4 })).toBe(
            `a ${reset} b`,
        );
    });

    it("keeps the escapes of a trimmed line", () => {
        expect(
            wrapText({ text: `${red} ${reset} word`, maximumWidth: 4 }),
        ).toBe(`${red}${reset}word`);
        expect(wrapText({ text: `word ${reset}`, maximumWidth: 4 })).toBe(
            `word${reset}`,
        );
        expect(wrapText({ text: red, maximumWidth: 4 })).toBe(red);
    });

    it("keeps a zero-width escape on the line it follows", () => {
        expect(wrapText({ text: "漢\u001b[0m\t\ta", maximumWidth: 1 })).toBe(
            "漢\u001b[0m\na",
        );
    });

    it("uses a custom newline", () => {
        expect(
            wrapText({
                text: "hello world",
                maximumWidth: 8,
                newline: "\r\n",
            }),
        ).toBe("hello\r\nworld");
    });

    it("does not change a frozen arguments object", () => {
        const input = Object.freeze({
            text: "hello world",
            maximumWidth: 8,
        });
        expect(wrapText(input)).toBe("hello\nworld");
        expect(input).toEqual({ text: "hello world", maximumWidth: 8 });
    });

    it("finishes a long run of spaces quickly", () => {
        const start = performance.now();
        expect(
            wrapText({ text: " ".repeat(100_000) + "a", maximumWidth: 8 }),
        ).toBe("a");
        expect(performance.now() - start).toBeLessThan(3000);
    });

    it("returns the whole wrap of a text longer than a million characters", () => {
        const word = "a".repeat(99);
        const wrapped = wrapText({
            text: `${word} `.repeat(10_001),
            maximumWidth: 100,
        });
        expect(wrapped.length).toBe(10_001 * 100 - 1);
        expect(wrapped.endsWith(`${word}\n${word}`)).toBe(true);
    });

    it("keeps leading whitespace only beside a first word that fits", () => {
        expect(wrapText({ text: "  ab cd", maximumWidth: 8 })).toBe("  ab cd");
        expect(wrapText({ text: "    return value", maximumWidth: 8 })).toBe(
            "return\nvalue",
        );
    });

    it("does not break a word at an escape inside it", () => {
        expect(
            wrapText({
                text: "aa hello\u001B[31mworld",
                maximumWidth: 8,
                breakLongWords: false,
            }),
        ).toBe("aa\nhello\u001B[31mworld");
        expect(
            wrapText({ text: "aa hello\u001B[31m world", maximumWidth: 8 }),
        ).toBe("aa hello\u001B[31m\nworld");
    });
});
