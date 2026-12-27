import { describe, expect, it } from "vitest";
import { getSubstringBeforeLast } from "./get-substring-before-last.js";

describe("getSubstringBeforeLast", () => {
    it("reads around the separator", () => {
        expect(getSubstringBeforeLast({ text: "a-b-c", separator: "-" })).toBe(
            "a-b",
        );
        expect(
            getSubstringBeforeLast({
                text: "abc",
                separator: "-",
                missing: "whole",
            }),
        ).toBe("abc");
        expect(getSubstringBeforeLast({ text: "abc", separator: "-" })).toBe(
            "",
        );
    });

    it.each([
        { text: "", expected: "" },
        { text: "👨‍👩‍👧", expected: "" },
        { text: "e\u0301", expected: "" },
        { text: "مرحبا", expected: "" },
        { text: "你好", expected: "" },
    ])(
        "returns empty for $text without the separator",
        ({ text, expected }) => {
            expect(getSubstringBeforeLast({ text, separator: "-" })).toBe(
                expected,
            );
        },
    );

    it("skips a separator inside a grapheme", () => {
        expect(
            getSubstringBeforeLast({ text: "ae-e\u0301", separator: "e" }),
        ).toBe("a");
        expect(
            getSubstringBeforeLast({ text: "e\u0301", separator: "e" }),
        ).toBe("");
    });

    it("does not change a frozen arguments object", () => {
        const input = Object.freeze({ text: "a-b-c", separator: "-" });
        expect(getSubstringBeforeLast(input)).toBe("a-b");
        expect(input).toEqual({ text: "a-b-c", separator: "-" });
    });

    it("finishes a long scan quickly", () => {
        const text = `b-${"a".repeat(100_000)}`;
        const started = Date.now();
        expect(getSubstringBeforeLast({ text, separator: "-" })).toBe("b");
        expect(Date.now() - started).toBeLessThan(3000);
    });
});
