import { describe, expect, it } from "vitest";
import { maximumGeneratedLength } from "../constants/limits.constant.js";
import { padToLength, repeatPad } from "./padding.util.js";

describe("padding", () => {
    it("pads, repeats and clamps generated text", () => {
        expect(padToLength("a", 3, " ", "center", "grapheme")).toBe(" a ");
        expect(padToLength("abcd", 3, " ", "center", "grapheme")).toBe("abcd");
        expect(padToLength("a", 3, "", "end", "grapheme")).toBe("a");
        expect(padToLength("a", 4, ".", "end", "grapheme")).toBe("a...");
        expect(padToLength("a", 4, " ", "start", "grapheme")).toBe("   a");
        expect(repeatPad("xy", 3, "grapheme")).toBe("xyx");
        expect(repeatPad("", 3, "grapheme")).toBe("");
        expect(repeatPad("x", 0, "grapheme")).toBe("");
    });

    it("clamps a pad string longer than the generated bound", () => {
        const padString = "x".repeat(maximumGeneratedLength + 5);
        expect(padToLength("", 2, padString, "end", "grapheme")).toBe("xx");
        const text = "a".repeat(800_000) + "END";
        expect(
            padToLength(text, 3_000_000, " ", "start", "grapheme").endsWith(
                "END",
            ),
        ).toBe(true);
        expect(
            padToLength(text, 3_000_000, " ", "end", "grapheme").startsWith(
                text,
            ),
        ).toBe(true);
    });
});

describe("repeatPad at the limit", () => {
    it("ends on a whole unit", () => {
        for (const count of [700_000, 2_000_000]) {
            const padding = repeatPad("😀a", count, "grapheme");

            expect(padding.length).toBe(maximumGeneratedLength - 1);
            expect(padding.endsWith("😀a")).toBe(true);
        }
        const long = "é".repeat(maximumGeneratedLength + 1);

        expect(repeatPad(long, 3, "grapheme").length).toBe(3);
    });
});
