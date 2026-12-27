import { describe, expect, it } from "vitest";
import { getExcerpt } from "./get-excerpt.js";

describe("getExcerpt", () => {
    it("keeps short text and cuts long text on a word", () => {
        expect(getExcerpt("Hi")).toBe("Hi");
        expect(
            getExcerpt({ text: "The quick brown fox", maximumLength: 12 }),
        ).toBe("The quick…");
        expect(
            getExcerpt({
                text: "The quick brown fox",
                maximumLength: 12,
                breakOnWord: false,
            }),
        ).toBe("The quick b…");
        expect(getExcerpt("")).toBe("");
        expect(getExcerpt({ text: "", maximumLength: 12 })).toBe("");
        expect(getExcerpt({ text: "👨‍👩‍👧", maximumLength: 12 })).toBe("👨‍👩‍👧");
        expect(getExcerpt({ text: "e\u0301", maximumLength: 12 })).toBe(
            "e\u0301",
        );
        expect(getExcerpt({ text: "مرحبا", maximumLength: 12 })).toBe("مرحبا");
        expect(getExcerpt({ text: "你好", maximumLength: 12 })).toBe("你好");
        expect(getExcerpt({ text: "a\r\nb", maximumLength: 12 })).toBe(
            "a\r\nb",
        );
        expect(getExcerpt({ text: "\uD800ab", maximumLength: 12 })).toBe(
            "\uD800ab",
        );
        expect(getExcerpt("hello world")).toBe("hello world");
    });

    it("applies the cutting rules", () => {
        expect(
            getExcerpt({
                text: "hello world foo",
                maximumLength: 8,
                breakOnWord: true,
                omission: "…",
            }),
        ).toBe("hello…");
        expect(
            getExcerpt({
                text: "hello world foo bar",
                maximumLength: 12,
                breakOnWord: true,
                omission: "…",
            }),
        ).toBe("hello world…");
        expect(
            getExcerpt({
                text: "hello world",
                maximumLength: 7,
                breakOnWord: true,
                omission: "…",
            }),
        ).toBe("hello…");
        expect(
            getExcerpt({
                text: "hello world",
                maximumLength: 8,
                breakOnWord: false,
                omission: "…",
            }),
        ).toBe("hello w…");
        expect(
            getExcerpt({
                text: "abcdefghij",
                maximumLength: 5,
                breakOnWord: true,
                omission: "…",
            }),
        ).toBe("abcd…");
        expect(
            getExcerpt({
                text: "hello world",
                maximumLength: 2,
                breakOnWord: true,
                omission: "....",
            }),
        ).toBe("..");
        expect(
            getExcerpt({
                text: "hello world",
                maximumLength: 8,
                breakOnWord: true,
            }),
        ).toBe("hello…");
    });

    it.each(["\u00a0", "\u2007", "\u202f"])(
        "does not break at the no-break space %j",
        (space) => {
            const text = `Price: 10${space}000 km away`;

            expect(getExcerpt({ text, maximumLength: 12 })).toBe("Price:…");
        },
    );

    it("clamps a negative, fractional or NaN length", () => {
        expect(getExcerpt({ text: "a", maximumLength: 0 })).toBe("");
        expect(getExcerpt({ text: "hello", maximumLength: -1 })).toBe("");
        expect(getExcerpt({ text: "hello world", maximumLength: 8.9 })).toBe(
            "hello…",
        );
        expect(getExcerpt({ text: "hello", maximumLength: Number.NaN })).toBe(
            "",
        );
    });

    it("does not change a frozen arguments object", () => {
        const input = Object.freeze({
            text: "The quick brown fox",
            maximumLength: 12,
        });
        expect(getExcerpt(input)).toBe("The quick…");
        expect(input).toEqual({
            text: "The quick brown fox",
            maximumLength: 12,
        });
    });

    it("finishes a long input quickly", () => {
        const text = `${"word ".repeat(20_000)}end`;
        const started = Date.now();
        getExcerpt({ text, maximumLength: 40 });
        expect(Date.now() - started).toBeLessThan(3000);
    });
});
