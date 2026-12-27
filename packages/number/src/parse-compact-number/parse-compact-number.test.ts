import { describe, expect, it } from "vitest";
import { parseCompactNumber } from "./parse-compact-number.js";

describe("parseCompactNumber", () => {
    it.each([
        ["1.2K", 1200],
        ["50k", 50_000],
        ["1.1M", 1_100_000],
        ["3 Bn", 3e9],
        ["2T", 2e12],
        ["1.5 million", 1_500_000],
        ["2.5 lakh", 250_000],
        ["2 Cr", 2e7],
        ["2 crores", 2e7],
        ["3 lakhs", 300_000],
        ["3 lacs", 300_000],
        ["3 lakh crore", 3e12],
        [" -1.5k ", -1500],
        ["1,250", 1250],
        ["42", 42],
    ])("reads %j", (text, value) => {
        expect(parseCompactNumber(text)).toBe(value);
    });

    it.each(["", "K", "5 km", "1.2X", "$5k", "1,5K", "1.2.3M", "5 M M"])(
        "refuses %j",
        (text) => {
            expect(parseCompactNumber(text)).toBeUndefined();
        },
    );

    it("reads what Intl compact notation writes", () => {
        const locales = [
            "en",
            "en-IN",
            "de",
            "de-CH",
            "fr",
            "es",
            "it",
            "pt-BR",
            "nl",
            "pl",
            "ru",
            "sv",
            "tr",
            "ja",
            "zh",
            "ko",
            "hi",
            "bn",
            "ar-EG",
        ];
        const values = [
            5, 1000, 1500, 2000, 2500, 3000, 12_000, 1_500_000, 1_500_000_000,
            350_000, 1_200_000, 5_000_000, 25_000_000, 3_000_000_000,
            7_500_000_000_000, -1_200_000,
        ];
        for (const locale of locales) {
            for (const compactDisplay of ["short", "long"] as const) {
                const formatter = new Intl.NumberFormat(locale, {
                    notation: "compact",
                    compactDisplay,
                });
                for (const value of values) {
                    const text = formatter.format(value);
                    // French writes a thousand as a word with no digit.
                    if (!/\p{Nd}/u.test(text)) continue;
                    // Bengali writes its crore for two sizes.
                    if (locale === "bn" && /\p{Nd}\s?কো$/u.test(text)) continue;
                    // Compact notation rounds, so compare with what it shows.
                    const read = parseCompactNumber({ text, locale });
                    expect([
                        locale,
                        text,
                        formatter.format(read ?? NaN),
                    ]).toEqual([locale, text, text]);
                }
            }
        }
    });

    it.each([
        ["4 na libo", "fil", 4000],
        ["4 na milyon", "fil-PH", 4e6],
        ["3 miliony", "dsb", 3e6],
        ["4 miliardy", "hsb", 4e9],
        ["101 \u043c\u0458.", "mk", 101e9],
        ["1 mili\u00e3u-ita", "yrl", 1e6],
        ["elfu 2", "sw", 2000],
        ["elfu -1.5", "sw", -1500],
        ["Dubu 1", "ha", 1000],
        ["-apem 1", "ak", -1000],
    ])("reads %j in %s", (text, locale, value) => {
        expect(parseCompactNumber({ text, locale })).toBe(value);
    });

    it.each([
        ["elfu 2", "en"],
        ["K 5", "en"],
        ["about 5", "en"],
        ["2 elfu", "sw"],
        ["elfu 2 x", "sw"],
    ])("refuses %j in %s", (text, locale) => {
        expect(parseCompactNumber({ text, locale })).toBeUndefined();
    });

    it.each(["1,234K", "5", "1.2K"])(
        "gives undefined for %j in a locale that is not a language tag",
        (text) => {
            expect(
                parseCompactNumber({ text, locale: "de_DE" }),
            ).toBeUndefined();
        },
    );

    it("reads Cr as a crore but not CR, which marks a credit", () => {
        for (const text of ["2 Cr", "2 cr", "2 crore", "2 CRORE"]) {
            expect([text, parseCompactNumber(text)]).toEqual([text, 2e7]);
        }
        for (const text of ["2 CR", "2CR", "2 CR."]) {
            expect(parseCompactNumber(text)).toBeUndefined();
        }
    });

    it("reads no word for 10^16 or more", () => {
        const read = (text: string): number | undefined =>
            parseCompactNumber({ text, locale: "ja" });
        expect(read("1000兆")).toBe(1e15);
        expect(read("1京")).toBeUndefined();
    });

    it("has no answer past the number range", () => {
        expect(parseCompactNumber(`1${"0".repeat(308)}M`)).toBeUndefined();
    });
});

describe("parseCompactNumber on a T that means a thousand", () => {
    it.each(["de", "de-AT", "nl", "nb", "nn", "no", "sv", "pl"])(
        "refuses it in %s",
        (locale) => {
            for (const text of ["5 T", "5T", "5 t"]) {
                expect(parseCompactNumber({ text, locale })).toBeUndefined();
            }
        },
    );

    it("reads it as a trillion in English and a thousand in Danish", () => {
        expect(parseCompactNumber("5T")).toBe(5e12);
        expect(parseCompactNumber({ text: "5 t", locale: "da" })).toBe(5000);
    });
});
