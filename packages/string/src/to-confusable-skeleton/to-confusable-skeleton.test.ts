import { describe, expect, it } from "vitest";
import { toConfusableSkeleton } from "./to-confusable-skeleton.js";

describe("toConfusableSkeleton", () => {
    it.each([
        ["p\u0430ypal", "paypal"],
        ["pay\u200Bp\u00ADal", "paypal"],
        ["m1", "rnl"],
        ["0I", "Ol"],
        ["\u{1D41A}\uFF41", "aa"],
        ["é", "e\u0301"],
        ["", ""],
        [" ", " "],
        ["\uD800", "\uD800"],
    ])("reads %j", (text, expected) => {
        expect(toConfusableSkeleton(text)).toBe(expected);
    });

    it("cuts a very long run of combining marks", () => {
        expect(toConfusableSkeleton(`q${"\u0301".repeat(100)}`)).toBe(
            `q${"\u0301".repeat(30)}`,
        );
    });

    it("reads a run of millions of combining marks", () => {
        expect(toConfusableSkeleton(`q${"\u0301".repeat(5_000_000)}`)).toBe(
            `q${"\u0301".repeat(30)}`,
        );
    });

    it("gives the same result when run on its own result", () => {
        const skeleton = toConfusableSkeleton("Ｐａｙ ℳ ﷺ Ω 東京");

        expect(toConfusableSkeleton(skeleton)).toBe(skeleton);
    });
});
