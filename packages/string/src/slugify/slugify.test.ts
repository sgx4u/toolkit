import { describe, expect, it } from "vitest";
import { slugify } from "./slugify.js";

describe("slugify", () => {
    it("maps the Latin letters that have no marks to remove", () => {
        expect(slugify("Ħal Far")).toBe("hal-far");
        expect(slugify("Ŧŋ łø")).toBe("tng-lo");
    });

    it("builds a lowercase slug and keeps Unicode letters", () => {
        expect(slugify("Café au lait")).toBe("cafe-au-lait");
        expect(slugify("Hello, World!")).toBe("hello-world");
        expect(slugify("  hello  ")).toBe("hello");
        expect(slugify("foo_bar")).toBe("foo-bar");
        expect(slugify("foo--bar")).toBe("foo-bar");
        expect(slugify("123")).toBe("123");
        expect(slugify("")).toBe("");
        expect(slugify("你好，世界")).toBe("你好-世界");
        expect(slugify("नमस्ते")).toBe("नमस्ते");
        expect(slugify({ text: "Hello World", separator: "_" })).toBe(
            "hello_world",
        );
        expect(slugify({ text: "Café", lowerCase: false })).toBe("Cafe");
        expect(slugify({ text: "a b", separator: "" })).toBe("ab");
    });

    it("slices on graphemes and trims a trailing separator", () => {
        expect(slugify({ text: "hello-world", maximumLength: 5 })).toBe(
            "hello",
        );
        expect(slugify({ text: "hello-world", maximumLength: 6 })).toBe(
            "hello",
        );
        expect(slugify({ text: "hello-world", maximumLength: 0 })).toBe("");
        expect(slugify({ text: "你-ab", maximumLength: 1 })).toBe("你");
        expect(slugify({ text: "hello-world", maximumLength: -1 })).toBe("");
        expect(slugify({ text: "hello-world", maximumLength: 2.9 })).toBe("he");
        expect(
            slugify({ text: "hello-world", maximumLength: Number.NaN }),
        ).toBe("");
        expect(slugify({ text: "Hello World", maximumLength: 50 })).toBe(
            "hello-world",
        );
        expect(
            slugify({
                text: "Hello",
                separator: "_",
                lowerCase: false,
                maximumLength: 3,
            }),
        ).toBe("Hel");
    });

    it("is idempotent after the first pass", () => {
        for (const text of ["Hello, World!", "Café", "a--b", "你好"]) {
            const once = slugify(text);
            expect(slugify(once)).toBe(once);
        }
    });

    it.each([
        { input: "👨‍👩‍👧", expected: "" },
        { input: "e\u0301", expected: "e" },
        { input: "مرحبا", expected: "مرحبا" },
        { input: "你好", expected: "你好" },
        { input: "\uD800", expected: "" },
        { input: "नमस्ते दुनिया", expected: "नमस्ते-दुनिया" },
        { input: "한국어 がぎ", expected: "한국어-がぎ" },
        { input: "❤\ufe0f love 1\ufe0f\u20e3 a", expected: "love-1-a" },
        { input: "Йод Ёлка", expected: "йод-ёлка" },
        { input: "Йод Ёлка".normalize("NFD"), expected: "йод-ёлка" },
        { input: "ǿǽ", expected: "oae" },
    ])("returns the exact result for a case", ({ input, expected }) => {
        expect(slugify(input)).toBe(expected);
    });

    it.each([
        {
            input: { text: "ab cd", separator: "--", maximumLength: 3 },
            expected: "ab",
        },
        {
            input: { text: "ab cd", separator: "--", maximumLength: 4 },
            expected: "ab",
        },
        {
            input: { text: "ab cd", separator: "--", maximumLength: 5 },
            expected: "ab--c",
        },
        {
            input: { text: "ab xx", separator: "x", maximumLength: 5 },
            expected: "abxxx",
        },
        { input: { text: "!!", maximumLength: 5 }, expected: "" },
    ])("handles a length and separator case", ({ input, expected }) => {
        expect(slugify(input)).toBe(expected);
    });

    it("does not change a frozen arguments object", () => {
        const input = Object.freeze({
            text: "Hello World",
            separator: "-",
            lowerCase: true,
        });
        expect(slugify(input)).toBe("hello-world");
        expect(input).toEqual({
            text: "Hello World",
            separator: "-",
            lowerCase: true,
        });
    });

    it("keeps 30 marks and stays fast", () => {
        const start = performance.now();
        const slug = slugify(`ก${"\u0e48\u0e38".repeat(50_000)}`);
        expect(slug).toHaveLength(31);
        expect(performance.now() - start).toBeLessThan(3000);
    });
});

describe("slugify apostrophes", () => {
    it.each([
        ["Don't stop", "dont-stop"],
        ["Children’s books", "childrens-books"],
        ["rock 'n' roll", "rock-n-roll"],
        ["l'été", "lete"],
    ])("slugifies %j", (text, expected) => {
        expect(slugify(text)).toBe(expected);
    });
});

describe("slugify joiners and digit apostrophes", () => {
    it.each([
        ["ශ්\u200dරී ලංකා", "ශ්\u200dරී-ලංකා"],
        ["র\u200d্যাব", "র\u200d্যাব"],
        ["می\u200cخواهم", "می\u200cخواهم"],
        ["a\u200d b", "a-b"],
        ["👨\u200d👩", ""],
        ["the 90's", "the-90s"],
    ])("slugs %s", (text, expected) => {
        expect(slugify(text)).toBe(expected);
    });

    it("leaves no joiner at the end of a cut slug", () => {
        const text = "کتاب می\u200cخوانم";

        expect(slugify({ text, maximumLength: 7 })).toBe("کتاب-می");
        expect(slugify({ text, maximumLength: 8 })).toBe("کتاب-می\u200cخ");
    });
});
