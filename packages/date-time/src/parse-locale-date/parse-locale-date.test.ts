import { describe, expect, it, vi } from "vitest";
import { formatTimeZoneName, parseLocaleDate } from "../index.js";

describe("locale dates and zone names", () => {
    it("parses an en-US numeric date and names a zone offset", () => {
        expect(
            parseLocaleDate({
                value: "11/26/2026",
                locale: "en-US",
                timeZone: "UTC",
            })?.toISOString(),
        ).toBe("2026-11-26T00:00:00.000Z");
        expect(
            parseLocaleDate({
                value: "02/30/2026",
                locale: "en-US",
                timeZone: "UTC",
            }),
        ).toBeUndefined();
        expect(
            formatTimeZoneName({
                timeZone: "Asia/Kolkata",
                locale: "en-US",
                style: "longOffset",
                at: "2026-01-01T00:00:00Z",
            }),
        ).toBe("GMT+05:30");
    });
});

describe("parseLocaleDate shape checks and literal pattern parts", () => {
    it("throws a TypeError when value is not a string", () => {
        expect(() => parseLocaleDate({ value: 5 as never })).toThrow(TypeError);
    });

    it("returns undefined for text that is not a date in the default locale", () => {
        expect(
            parseLocaleDate({ value: "nope", timeZone: "UTC" }),
        ).toBeUndefined();
    });

    it.each([
        { scenario: "too few parts", value: "11/26" },
        { scenario: "a non-numeric part", value: "ab/26/2026" },
    ])("returns undefined for $scenario", ({ value }) => {
        expect(
            parseLocaleDate({ value, locale: "en-US", timeZone: "UTC" }),
        ).toBeUndefined();
    });

    it("reads a Bulgarian date that ends with the literal year marker", () => {
        expect(
            parseLocaleDate({
                value: "26.11.2000 г.",
                locale: "bg",
                timeZone: "UTC",
            })?.toISOString(),
        ).toBe("2000-11-26T00:00:00.000Z");
    });

    it("rejects a Bulgarian date whose year marker is not the literal", () => {
        expect(
            parseLocaleDate({
                value: "26.11.2000 5",
                locale: "bg",
                timeZone: "UTC",
            }),
        ).toBeUndefined();
    });
});

describe("parseLocaleDate round trips with the numeric Intl format", () => {
    const locales = [
        "en-US",
        "en-GB",
        "de",
        "fr",
        "ja",
        "ko",
        "hu",
        "bg",
        "sr",
        "he",
        "ar",
        "ar-EG",
        "fa-IR",
        "th-TH",
        "hi-IN-u-nu-deva",
        "ja-JP-u-ca-japanese",
        "th-TH-u-ca-buddhist",
        "zh-TW",
        "nl",
        "pl",
    ];
    const days = ["2000-11-26", "2026-01-05", "2026-12-31", "2024-02-29"];

    it.each(locales)("reads what Intl writes for %s", (locale) => {
        for (const day of days) {
            const text = new Intl.DateTimeFormat(locale, {
                timeZone: "UTC",
                calendar: "gregory",
                year: "numeric",
                month: "2-digit",
                day: "2-digit",
            }).format(new Date(`${day}T00:00:00Z`));

            expect(
                parseLocaleDate({
                    value: text,
                    locale,
                    timeZone: "UTC",
                })?.toISOString(),
            ).toBe(`${day}T00:00:00.000Z`);
        }
    });

    it("reads the Buddhist-calendar locale as Gregorian", () => {
        expect(
            parseLocaleDate({
                value: "26/11/2026",
                locale: "th-TH",
                timeZone: "UTC",
            })?.toISOString(),
        ).toBe("2026-11-26T00:00:00.000Z");
    });

    it("reads Arabic-Indic digits and direction marks", () => {
        expect(
            parseLocaleDate({
                value: "٢٦‏/١١‏/٢٠٢٦",
                locale: "ar-EG",
                timeZone: "UTC",
            })?.toISOString(),
        ).toBe("2026-11-26T00:00:00.000Z");
        expect(
            parseLocaleDate({
                value: "26‏/11‏/2026",
                locale: "ar",
                timeZone: "UTC",
            })?.toISOString(),
        ).toBe("2026-11-26T00:00:00.000Z");
    });

    it("reads a suffix with or without its marker", () => {
        for (const value of ["26.11.2026 г.", "26.11.2026"]) {
            expect(
                parseLocaleDate({
                    value,
                    locale: "bg",
                    timeZone: "UTC",
                })?.toISOString(),
            ).toBe("2026-11-26T00:00:00.000Z");
        }
    });

    it.each(["1e1/1e1/2026", "+1/+2/2026", "1/2/2026x", "1/2/26", "١/2/2026"])(
        "rejects %s",
        (value) => {
            expect(
                parseLocaleDate({ value, locale: "en-US", timeZone: "UTC" }),
            ).toBeUndefined();
        },
    );

    it("reports a bad zone or locale even when the text does not match", () => {
        expect(() =>
            parseLocaleDate({ value: "nope", timeZone: "Mars/Base" }),
        ).toThrow(RangeError);
        expect(() =>
            parseLocaleDate({ value: "nope", locale: "not a tag" }),
        ).toThrow(RangeError);
    });
});

describe("parseLocaleDate with names between the numbers", () => {
    it("needs the text between the numbers and not the text at the end", () => {
        const parts: Intl.DateTimeFormatPart[] = [
            { type: "year", value: "2000" },
            { type: "literal", value: "年" },
            { type: "month", value: "11" },
            { type: "literal", value: "月" },
            { type: "day", value: "26" },
            { type: "literal", value: "日" },
        ];
        const spy = vi
            .spyOn(Intl.DateTimeFormat.prototype, "formatToParts")
            .mockReturnValue(parts);
        try {
            const read = (value: string): string | undefined =>
                parseLocaleDate({
                    value,
                    locale: "ja",
                    // A fixed offset, because `Intl` is replaced here.
                    timeZone: "+00:00",
                })?.toISOString();

            expect(read("2026年11月5日")).toBe("2026-11-05T00:00:00.000Z");
            expect(read("2026年11月5")).toBe("2026-11-05T00:00:00.000Z");
            expect(read("2026115")).toBeUndefined();
        } finally {
            spy.mockRestore();
        }
    });
});
