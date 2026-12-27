import { describe, expect, it } from "vitest";
import { slugifyTransliterated } from "./slugify-transliterated.js";

describe("slugifyTransliterated", () => {
    it("transliterates and then slugifies", () => {
        expect(slugifyTransliterated("Привет мир")).toBe("privet-mir");
        expect(slugifyTransliterated({ text: "Über", locale: "de" })).toBe(
            "ueber",
        );
        expect(
            slugifyTransliterated({ text: "Hello World", locale: "en" }),
        ).toBe("hello-world");
        expect(
            slugifyTransliterated({
                text: "Hello World",
                locale: ["en", "tr"],
            }),
        ).toBe("hello-world");
        expect(
            slugifyTransliterated({
                text: "İSTANBUL ISPARTA",
                locale: "tr",
            }),
        ).toBe("istanbul-isparta");
        expect(slugifyTransliterated({ text: "Übung ẞ", locale: "de" })).toBe(
            "uebung-ss",
        );
        expect(slugifyTransliterated({ text: "a b", separator: "" })).toBe(
            "ab",
        );
        expect(slugifyTransliterated({ text: "Hello", lowerCase: false })).toBe(
            "Hello",
        );
        expect(slugifyTransliterated({ text: "Hello", locale: "en_US" })).toBe(
            "hello",
        );
    });

    it.each([
        { input: "", expected: "" },
        { input: "👨‍👩‍👧", expected: "" },
        { input: "e\u0301", expected: "e" },
        { input: "مرحبا", expected: "mrhba" },
        { input: "你好", expected: "你好" },
        { input: "\uD800", expected: "" },
    ])("returns the exact result for $input", ({ input, expected }) => {
        expect(slugifyTransliterated(input)).toBe(expected);
    });

    it("does not change a frozen arguments object", () => {
        const input = Object.freeze({
            text: "Hello World",
            locale: "en",
            separator: "-",
            lowerCase: true,
        });
        expect(slugifyTransliterated(input)).toBe("hello-world");
        expect(input).toEqual({
            text: "Hello World",
            locale: "en",
            separator: "-",
            lowerCase: true,
        });
    });

    it("finishes a long string quickly", () => {
        const start = performance.now();
        expect(slugifyTransliterated("Привет ".repeat(10_000))).toContain(
            "privet",
        );
        expect(performance.now() - start).toBeLessThan(3000);
    });
});

describe("slugifyTransliterated apostrophes", () => {
    it("drops them inside a word", () => {
        expect(slugifyTransliterated("Don't read Children’s books")).toBe(
            "dont-read-childrens-books",
        );
    });
});

describe("slugifyTransliterated joiners and signs", () => {
    it.each([
        ["क्\u200cया", "kya"],
        ["ज़रा फ़िल्म", "zara-film"],
        ["the 90's", "the-90s"],
    ])("slugs %s", (text, expected) => {
        expect(slugifyTransliterated(text)).toBe(expected);
    });
});
