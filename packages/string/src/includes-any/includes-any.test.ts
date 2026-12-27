import { describe, expect, it } from "vitest";
import { includesAny } from "./includes-any.js";

describe("includesAny", () => {
    it("accepts one match", () => {
        expect(includesAny({ text: "hello", searches: ["x", "ell"] })).toBe(
            true,
        );
        expect(includesAny({ text: "hello", searches: [] })).toBe(false);
        expect(includesAny({ text: "hello", searches: ["x", "y"] })).toBe(
            false,
        );
    });

    it.each([
        { text: "", searches: ["x", "ell"], expected: false },
        { text: "👨‍👩‍👧", searches: ["x", "ell"], expected: false },
        { text: "e\u0301", searches: ["x", "ell"], expected: false },
        { text: "مرحبا", searches: ["x", "ell"], expected: false },
        { text: "你好", searches: ["x", "ell"], expected: false },
    ])("returns $expected for $text", ({ text, searches, expected }) => {
        expect(includesAny({ text, searches })).toBe(expected);
    });

    it("folds the text with the search locale", () => {
        expect(
            includesAny({
                text: "ABC",
                searches: ["abc"],
                ignoreCase: true,
                locale: "en",
            }),
        ).toBe(true);
        expect(
            includesAny({
                text: "I",
                searches: ["x", "ı"],
                ignoreCase: true,
                locale: "tr-TR",
            }),
        ).toBe(true);
        expect(
            includesAny({
                text: "I",
                searches: ["ı"],
                ignoreCase: true,
                locale: "en",
            }),
        ).toBe(false);
    });

    it("skips a match inside a grapheme", () => {
        expect(includesAny({ text: "e\u0301x", searches: ["e", "y"] })).toBe(
            false,
        );
    });

    it("ignores a malformed locale", () => {
        expect(
            includesAny({
                text: "Hello",
                searches: ["HELLO"],
                ignoreCase: true,
                locale: "en_US",
            }),
        ).toBe(true);
    });

    it("does not change a frozen list or arguments object", () => {
        const searches = Object.freeze(["x", "ell"]);
        const input = Object.freeze({ text: "hello", searches });
        expect(includesAny(input)).toBe(true);
        expect(searches).toEqual(["x", "ell"]);
    });

    it("finishes a long scan quickly", () => {
        const text = `${"a".repeat(100_000)}b`;
        const started = Date.now();
        expect(includesAny({ text, searches: ["z", "b"] })).toBe(true);
        expect(Date.now() - started).toBeLessThan(3000);
    });

    it("tells upper from lower case by default", () => {
        expect(includesAny({ text: "hello", searches: ["HE"] })).toBe(false);
    });
});
