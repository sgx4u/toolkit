import { describe, expect, it } from "vitest";
import { parseLocaleNumber } from "./parse-locale-number.js";

describe("parseLocaleNumber", () => {
    it.each(["fr", "pl"])("reads any of the group spaces in %s", (locale) => {
        for (const space of [" ", "\u00a0", "\u202f"]) {
            const text = `1${space}234,5`;
            expect(parseLocaleNumber({ text, locale })).toBe(1234.5);
        }
    });

    it("reads the hyphen where the locale writes another minus sign", () => {
        for (const text of ["-5", "\u22125"]) {
            expect(parseLocaleNumber({ text, locale: "sv" })).toBe(-5);
        }
    });

    it("reads locale digits and separators", () => {
        expect(parseLocaleNumber({ text: "1,234.5", locale: "en" })).toBe(
            1234.5,
        );
        expect(parseLocaleNumber({ text: "1.234,56", locale: "de" })).toBe(
            1234.56,
        );
        expect(parseLocaleNumber({ text: "1234,56", locale: "de" })).toBe(
            1234.56,
        );
        expect(parseLocaleNumber({ text: "1\u202f234,56", locale: "fr" })).toBe(
            1234.56,
        );
        expect(parseLocaleNumber({ text: "1 234,56", locale: "fr" })).toBe(
            1234.56,
        );
        expect(parseLocaleNumber({ text: "١٢٣٤٫٥", locale: "ar-EG" })).toBe(
            1234.5,
        );
    });

    it("reads signs and rejects junk", () => {
        expect(parseLocaleNumber({ text: "-1.5", locale: "en" })).toBe(-1.5);
        expect(parseLocaleNumber({ text: "+1.5", locale: "en" })).toBe(1.5);
        expect(
            parseLocaleNumber({ text: "1.234,56.7", locale: "de" }),
        ).toBeUndefined();
        expect(
            parseLocaleNumber({ text: "1.23,4", locale: "en" }),
        ).toBeUndefined();
        expect(
            parseLocaleNumber({ text: "1.5x", locale: "en" }),
        ).toBeUndefined();
    });

    it("ignores spaces around the number, but not after a sign", () => {
        const read = (text: string, locale = "en"): number | undefined =>
            parseLocaleNumber({ text, locale });
        expect(read(" 1.5")).toBe(1.5);
        expect(read("12 ")).toBe(12);
        expect(read("\t-1,234.5\n")).toBe(-1234.5);
        expect(read("\u200e 12 \u200e")).toBe(12);
        expect(read("\u00a01\u202f234,5\u00a0", "fr")).toBe(1234.5);
        expect(read(" ")).toBeUndefined();
        expect(read("- 5")).toBeUndefined();
        expect(read("1 2")).toBeUndefined();
    });

    it.each(["de_DE", "en_US", ""])(
        "gives undefined for the locale %j",
        (locale) => {
            expect(
                parseLocaleNumber({ text: "1,234", locale }),
            ).toBeUndefined();
        },
    );

    it.each([
        ["bn", "1234", 1234],
        ["bn", "12,34,567.5", 1_234_567.5],
        ["mr", "-1234", -1234],
        ["ne", "5", 5],
        ["ar-EG", "1234", 1234],
        ["ar-EG", "1\u066c234\u066b5", 1234.5],
        ["fa", "5", 5],
    ])(
        "reads 0 to 9 with the separators of %s in %j",
        (locale, text, value) => {
            expect(parseLocaleNumber({ text, locale })).toBe(value);
        },
    );

    it("refuses two kinds of digits, and digits of another locale", () => {
        for (const [locale, text] of [
            ["ar-EG", "1\u0662"],
            ["ar-EG", "\u06621"],
            ["ar-EG", "1.5"],
            ["en", "\u0661"],
            ["bn", "\u0661"],
        ] as const) {
            expect(parseLocaleNumber({ text, locale })).toBeUndefined();
        }
    });

    it("accepts a group separator only between two digits", () => {
        for (const text of [
            "1,234,",
            ",123",
            "1,,234",
            "1,",
            "+,123",
            "1,.5",
        ]) {
            expect(parseLocaleNumber({ text, locale: "en" })).toBeUndefined();
        }
        expect(parseLocaleNumber({ text: "12,34,567.5", locale: "en" })).toBe(
            1234567.5,
        );
        expect(parseLocaleNumber({ text: "1.234,5", locale: "de" })).toBe(
            1234.5,
        );
    });

    it.each([
        ["en", "1,50"],
        ["en", "1,5"],
        ["en", "1,2345"],
        ["en", "1234,567"],
        ["en", "1,23,45"],
        ["en", "12,345,67,890"],
        ["en", "123,45,678"],
        ["en", "0,500"],
        ["de", "1.5"],
        ["fr", "1 50"],
    ])("refuses groups of the wrong size in %s: %j", (locale, text) => {
        expect(parseLocaleNumber({ text, locale })).toBeUndefined();
    });

    it("reads either apostrophe in Swiss groups", () => {
        for (const text of ["1'000.50", "1’000.50"]) {
            expect(parseLocaleNumber({ text, locale: "de-CH" })).toBe(1000.5);
        }
    });

    it("reads every Intl.NumberFormat sample, including bidi marks", () => {
        expect(
            parseLocaleNumber({
                text: "\u061C-\u0661\u066B\u0665",
                locale: "ar-EG",
            }),
        ).toBe(-1.5);

        const locales = [
            "ar",
            "ar-EG",
            "ar-SA",
            "fa",
            "fa-IR",
            "he",
            "he-IL",
            "hi",
            "bn",
            "de",
            "fr",
            "de-CH",
            "en-IN",
            "es",
            "pt-BR",
            "ja",
            "zh",
            "ru",
            "sv",
            "en",
            "en-US",
            "it",
            "nl",
            "pl",
            "tr",
            "ko",
            "th",
            "vi",
            "id",
            "uk",
            "cs",
            "fi",
        ];
        const numbers = [-1.5, 1.5, -1234567.8, 1234567.8, -0.5, 42];
        for (const locale of locales) {
            const formatter = new Intl.NumberFormat(locale);
            for (const number of numbers) {
                expect(
                    parseLocaleNumber({
                        text: formatter.format(number),
                        locale,
                    }),
                ).toBe(number);
            }
        }
    });
});
