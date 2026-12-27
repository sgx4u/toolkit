import { describe, expect, it } from "vitest";
import { getSubstringAfter } from "./get-substring-after.js";

describe("getSubstringAfter", () => {
    it("reads around the separator", () => {
        expect(getSubstringAfter({ text: "a-b-c", separator: "-" })).toBe(
            "b-c",
        );
        expect(
            getSubstringAfter({
                text: "abc",
                separator: "-",
                missing: "whole",
            }),
        ).toBe("abc");
        expect(getSubstringAfter({ text: "abc", separator: "-" })).toBe("");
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
            expect(getSubstringAfter({ text, separator: "-" })).toBe(expected);
        },
    );

    it("skips a separator inside a grapheme", () => {
        expect(getSubstringAfter({ text: "e\u0301-e-x", separator: "e" })).toBe(
            "-x",
        );
        expect(getSubstringAfter({ text: "a\r\nb", separator: "\n" })).toBe(
            "b",
        );
    });

    it("does not change a frozen arguments object", () => {
        const input = Object.freeze({ text: "a-b-c", separator: "-" });
        expect(getSubstringAfter(input)).toBe("b-c");
        expect(input).toEqual({ text: "a-b-c", separator: "-" });
    });

    it("finishes a long scan quickly", () => {
        const text = `${"a".repeat(100_000)}-b`;
        const started = Date.now();
        expect(getSubstringAfter({ text, separator: "-" })).toBe("b");
        expect(Date.now() - started).toBeLessThan(3000);
    });
});
