import { describe, expect, it } from "vitest";
import { replaceAllOccurrences } from "./replace-all-occurrences.js";

describe("replaceAllOccurrences", () => {
    it("replaces literally and restores lastIndex", () => {
        expect(
            replaceAllOccurrences({
                text: "a-a",
                pattern: "-",
                replacement: "_",
            }),
        ).toBe("a_a");
        expect(
            replaceAllOccurrences({
                text: "a$b",
                pattern: "$",
                replacement: "x",
            }),
        ).toBe("axb");
        expect(
            replaceAllOccurrences({
                text: "ab",
                pattern: "",
                replacement: "x",
            }),
        ).toBe("ab");
        expect(
            replaceAllOccurrences({
                text: "a",
                pattern: "a",
                replacement: "$&",
            }),
        ).toBe("$&");
        const expression = /a/g;
        expression.lastIndex = 1;
        expect(
            replaceAllOccurrences({
                text: "aba",
                pattern: expression,
                replacement: "c",
            }),
        ).toBe("cbc");
        expect(expression.lastIndex).toBe(1);
    });

    it.each([
        { text: "", expected: "" },
        { text: "👨‍👩‍👧", expected: "👨‍👩‍👧" },
        { text: "e\u0301", expected: "e\u0301" },
        { text: "مرحبا", expected: "مرحبا" },
        { text: "你好", expected: "你好" },
    ])(
        "leaves $text unchanged when the pattern is missing",
        ({ text, expected }) => {
            expect(
                replaceAllOccurrences({
                    text,
                    pattern: "-",
                    replacement: "_",
                }),
            ).toBe(expected);
        },
    );

    it.each([
        { pattern: /a/, expected: "xbxb" },
        { pattern: /a/g, expected: "xbxb" },
    ])("replaces every match for $pattern", ({ pattern, expected }) => {
        expect(
            replaceAllOccurrences({
                text: "abab",
                pattern,
                replacement: "x",
            }),
        ).toBe(expected);
    });

    it("returns the text when a regular expression cannot be copied", () => {
        expect(
            replaceAllOccurrences({
                text: "abc",
                pattern: { source: "(", flags: "g" } as RegExp,
                replacement: "x",
            }),
        ).toBe("abc");
    });

    it("skips a match inside a grapheme", () => {
        expect(
            replaceAllOccurrences({
                text: "e\u0301 e",
                pattern: "e",
                replacement: "x",
            }),
        ).toBe("e\u0301 x");
        expect(
            replaceAllOccurrences({
                text: "\uD800a",
                pattern: "a",
                replacement: "b",
            }),
        ).toBe("\uD800b");
    });

    it("does not change a frozen arguments object", () => {
        const input = Object.freeze({
            text: "a-a",
            pattern: "-",
            replacement: "_",
        });
        expect(replaceAllOccurrences(input)).toBe("a_a");
        expect(input).toEqual({
            text: "a-a",
            pattern: "-",
            replacement: "_",
        });
    });

    it("finishes a long scan quickly", () => {
        const text = "a-".repeat(50_000);
        const started = Date.now();
        expect(
            replaceAllOccurrences({
                text,
                pattern: "-",
                replacement: "_",
            }),
        ).toBe("a_".repeat(50_000));
        expect(Date.now() - started).toBeLessThan(3000);
    });

    it("replaces a carriage return or a line feed inside a Windows line end", () => {
        expect(
            replaceAllOccurrences({
                text: "a\r\nb",
                pattern: "\n",
                replacement: "|",
            }),
        ).toBe("a\r|b");
        expect(
            replaceAllOccurrences({
                text: "a\r\nb",
                pattern: "\r\n",
                replacement: "\n",
            }),
        ).toBe("a\nb");
    });
});
