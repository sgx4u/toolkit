import { describe, expect, it } from "vitest";
import { parsePercent } from "./parse-percent.js";

describe("parsePercent", () => {
    it.each([
        ["25%", 0.25],
        ["25 %", 0.25],
        ["25", 0.25],
        ["-0.5%", -0.005],
        ["%25", 0.25],
        ["-%25", -0.25],
        ["1,250%", 12.5],
    ])("reads %j", (text, ratio) => {
        expect(parsePercent(text)).toBe(ratio);
    });

    it.each([
        ["de", "12,5 %", 0.125],
        ["ar-EG", "\u0662\u0665\u066A\u061C", 0.25],
        ["tr", "-%25", -0.25],
        ["eu", "\u2212% 12,5", -0.125],
        ["eu", "% 12,5", 0.125],
    ])("reads the %s form", (locale, text, ratio) => {
        expect(parsePercent({ text, locale })).toBe(ratio);
    });

    it("gives undefined for a locale that is not a language tag", () => {
        expect(
            parsePercent({ text: "1,234 %", locale: "de_DE" }),
        ).toBeUndefined();
    });

    it("reads the negative percentage Intl writes in every locale", () => {
        for (const locale of ["eu", "tr", "de", "fr", "ar-EG", "fa", "he"]) {
            const text = new Intl.NumberFormat(locale, {
                style: "percent",
                maximumFractionDigits: 1,
            }).format(-0.125);
            expect([locale, parsePercent({ text, locale })]).toEqual([
                locale,
                -0.125,
            ]);
        }
    });

    it.each(["", "%", "abc", "2%5", "25%%", "12,5%"])("refuses %j", (text) => {
        expect(parsePercent(text)).toBeUndefined();
    });

    it("ignores spaces around the text, and reads % in any locale", () => {
        expect(parsePercent(" 25% ")).toBe(0.25);
        expect(parsePercent({ text: "25%", locale: "ar-EG" })).toBe(0.25);
        expect(parsePercent({ text: "٢٥٪", locale: "ar-EG" })).toBe(0.25);
    });
});
