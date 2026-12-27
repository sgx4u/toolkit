import { describe, expect, it } from "vitest";
import { convertCase } from "./convert-case.js";

describe("convertCase", () => {
    it("matches every example", () => {
        expect(convertCase({ text: "foo bar", case: "camel" })).toBe("fooBar");
        expect(convertCase({ text: "foo bar", case: "snake" })).toBe("foo_bar");
        expect(convertCase({ text: "foo bar", case: "title" })).toBe("Foo Bar");
        expect(convertCase({ text: "I", case: "lower", locale: "tr" })).toBe(
            "ı",
        );
    });

    it.each([
        { caseName: "camel", expected: "fooBar" },
        { caseName: "pascal", expected: "FooBar" },
        { caseName: "snake", expected: "foo_bar" },
        { caseName: "kebab", expected: "foo-bar" },
        { caseName: "constant", expected: "FOO_BAR" },
        { caseName: "dot", expected: "foo.bar" },
        { caseName: "path", expected: "foo/bar" },
        { caseName: "train", expected: "Foo-Bar" },
        { caseName: "pascal-snake", expected: "Foo_Bar" },
        { caseName: "sentence", expected: "Foo bar" },
        { caseName: "title", expected: "Foo Bar" },
        { caseName: "capital", expected: "Foo Bar" },
        { caseName: "no-case", expected: "foo bar" },
        { caseName: "lower", expected: "foo bar" },
        { caseName: "upper", expected: "FOO BAR" },
    ] as const)(
        'converts "foo bar" to $expected for the $caseName case',
        ({ caseName, expected }) => {
            expect(convertCase({ text: "foo bar", case: caseName })).toBe(
                expected,
            );
        },
    );

    it("passes programming, title and locale options through", () => {
        expect(
            convertCase({
                text: "foo-BAR",
                case: "camel",
                keepConsecutiveUppercase: true,
                locale: "en",
            }),
        ).toBe("fooBAR");
        expect(
            convertCase({
                text: "V1.2",
                case: "camel",
                mergeAmbiguousCharacters: true,
            }),
        ).toBe("v12");
        expect(
            convertCase({
                text: "war of peace",
                case: "title",
                style: "apa",
                smallWords: ["of"],
            }),
        ).toBe("War of Peace");
        expect(
            convertCase({ text: "istanbul", case: "title", locale: "tr" }),
        ).toBe("İstanbul");
        expect(convertCase({ text: "I", case: "upper", locale: "tr" })).toBe(
            "I",
        );
        expect(
            convertCase({
                text: "HELLO WORLD",
                case: "sentence",
                locale: "en",
            }),
        ).toBe("Hello world");
        expect(
            convertCase({ text: "hello world", case: "capital", locale: "en" }),
        ).toBe("Hello World");
        expect(
            convertCase({ text: "Hello World", case: "no-case", locale: "en" }),
        ).toBe("hello world");
        expect(convertCase({ text: "", case: "camel" })).toBe("");
    });

    it("keeps emoji, combining marks, \\r\\n and lone surrogates", () => {
        expect(convertCase({ text: "👨‍👩‍👧", case: "camel" })).toBe("👨‍👩‍👧");
        expect(convertCase({ text: "e\u0301", case: "camel" })).toBe("e\u0301");
        expect(convertCase({ text: "foo\r\nbar", case: "camel" })).toBe(
            "fooBar",
        );
        expect(convertCase({ text: "\uD800a", case: "camel" })).toBe("\uD800A");
        expect(convertCase({ text: "مرحبا", case: "camel" })).toBe("مرحبا");
        expect(convertCase({ text: "你好", case: "camel" })).toBe("你好");
    });

    it("ignores a malformed locale", () => {
        expect(convertCase({ text: "I", case: "lower", locale: "en_US" })).toBe(
            "i",
        );
    });

    it("does not change a frozen arguments object or small-word list", () => {
        const smallWords = Object.freeze(["of"]);
        const input = Object.freeze({
            text: "war of peace",
            case: "title" as const,
            style: "apa" as const,
            smallWords,
        });

        expect(convertCase(input)).toBe("War of Peace");
        expect(smallWords).toEqual(["of"]);
        expect(input.text).toBe("war of peace");
    });

    it("keeps words with an inner capital in title and capital case", () => {
        const text = "the iPhone from NASA";

        expect(
            convertCase({
                text,
                case: "title",
                style: "chicago",
                keepCapitals: true,
            }),
        ).toBe("The iPhone from NASA");
        expect(convertCase({ text, case: "capital", keepCapitals: true })).toBe(
            "The iPhone From NASA",
        );
        expect(convertCase({ text, case: "title" })).toBe(
            "The Iphone From Nasa",
        );
    });

    it("finishes a long hostile input quickly", () => {
        const hostile = "a-".repeat(50_000);
        const started = Date.now();
        expect(
            convertCase({ text: hostile, case: "camel" }).startsWith("aA"),
        ).toBe(true);
        expect(Date.now() - started).toBeLessThan(3000);
    });
});
