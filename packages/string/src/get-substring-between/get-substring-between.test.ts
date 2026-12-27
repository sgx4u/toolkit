import { describe, expect, it } from "vitest";
import { getSubstringBetween } from "./get-substring-between.js";

describe("getSubstringBetween", () => {
    it("reads between markers", () => {
        expect(
            getSubstringBetween({ text: "a[b]c", start: "[", end: "]" }),
        ).toBe("b");
        expect(getSubstringBetween({ text: "abc", start: "[", end: "]" })).toBe(
            "",
        );
        expect(
            getSubstringBetween({
                text: "abc",
                start: "[",
                end: "]",
                missing: "whole",
            }),
        ).toBe("abc");
    });

    it.each([
        { text: "", expected: "" },
        { text: "👨‍👩‍👧", expected: "" },
        { text: "e\u0301", expected: "" },
        { text: "مرحبا", expected: "" },
        { text: "你好", expected: "" },
    ])("returns empty for $text without markers", ({ text, expected }) => {
        expect(getSubstringBetween({ text, start: "[", end: "]" })).toBe(
            expected,
        );
    });

    it.each([
        {
            text: "a [b",
            missing: "empty" as const,
            expected: "",
        },
        {
            text: "a [b",
            missing: "whole" as const,
            expected: "a [b",
        },
        {
            text: "a b]",
            missing: "whole" as const,
            expected: "a b]",
        },
    ])("returns $expected for $text", ({ text, missing, expected }) => {
        expect(
            getSubstringBetween({
                text,
                start: "[",
                end: "]",
                missing,
            }),
        ).toBe(expected);
    });

    it("skips markers inside a grapheme", () => {
        expect(
            getSubstringBetween({
                text: "e\u0301[e]x",
                start: "e",
                end: "x",
            }),
        ).toBe("]");
    });

    it("does not change a frozen arguments object", () => {
        const input = Object.freeze({
            text: "a[b]c",
            start: "[",
            end: "]",
        });
        expect(getSubstringBetween(input)).toBe("b");
        expect(input).toEqual({ text: "a[b]c", start: "[", end: "]" });
    });

    it("finishes a long scan quickly", () => {
        const text = `[${"a".repeat(100_000)}]`;
        const started = Date.now();
        expect(getSubstringBetween({ text, start: "[", end: "]" })).toBe(
            "a".repeat(100_000),
        );
        expect(Date.now() - started).toBeLessThan(3000);
    });
});
