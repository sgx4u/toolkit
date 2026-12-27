import { describe, expect, it } from "vitest";
import { getSubstringAfterLast } from "./get-substring-after-last.js";

describe("getSubstringAfterLast", () => {
    it("reads around the separator", () => {
        expect(getSubstringAfterLast({ text: "a-b-c", separator: "-" })).toBe(
            "c",
        );
        expect(
            getSubstringAfterLast({
                text: "abc",
                separator: "-",
                missing: "whole",
            }),
        ).toBe("abc");
        expect(getSubstringAfterLast({ text: "abc", separator: "-" })).toBe("");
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
            expect(getSubstringAfterLast({ text, separator: "-" })).toBe(
                expected,
            );
        },
    );

    it("skips a separator inside a grapheme", () => {
        expect(
            getSubstringAfterLast({ text: "ae-e\u0301", separator: "e" }),
        ).toBe("-e\u0301");
    });

    it("does not change a frozen arguments object", () => {
        const input = Object.freeze({ text: "a-b-c", separator: "-" });
        expect(getSubstringAfterLast(input)).toBe("c");
        expect(input).toEqual({ text: "a-b-c", separator: "-" });
    });

    it("finishes a long scan quickly", () => {
        const text = `b-${"a".repeat(100_000)}`;
        const started = Date.now();
        expect(getSubstringAfterLast({ text, separator: "-" })).toBe(
            "a".repeat(100_000),
        );
        expect(Date.now() - started).toBeLessThan(3000);
    });
});
