import { describe, expect, it } from "vitest";
import { getSubstringBefore } from "./get-substring-before.js";

describe("getSubstringBefore", () => {
    it("reads around the separator", () => {
        expect(getSubstringBefore({ text: "a-b-c", separator: "-" })).toBe("a");
        expect(
            getSubstringBefore({
                text: "abc",
                separator: "-",
                missing: "whole",
            }),
        ).toBe("abc");
        expect(getSubstringBefore({ text: "abc", separator: "-" })).toBe("");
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
            expect(getSubstringBefore({ text, separator: "-" })).toBe(expected);
        },
    );

    it("skips a separator inside a grapheme", () => {
        expect(
            getSubstringBefore({ text: "e\u0301-e-x", separator: "e" }),
        ).toBe("e\u0301-");
    });

    it("does not change a frozen arguments object", () => {
        const input = Object.freeze({ text: "a-b-c", separator: "-" });
        expect(getSubstringBefore(input)).toBe("a");
        expect(input).toEqual({ text: "a-b-c", separator: "-" });
    });

    it("finishes a long scan quickly", () => {
        const text = `${"a".repeat(100_000)}-b`;
        const started = Date.now();
        expect(getSubstringBefore({ text, separator: "-" })).toBe(
            "a".repeat(100_000),
        );
        expect(Date.now() - started).toBeLessThan(3000);
    });
});
