import { describe, expect, it, vi } from "vitest";
import { parseLocaleDate } from "./parse-locale-date.js";

describe("parseLocaleDate", () => {
    it("parses numeric dates in the locale order", () => {
        expect(
            parseLocaleDate({
                value: "11/26/2026",
                locale: "en-US",
                timeZone: "UTC",
            })?.toISOString(),
        ).toBe("2026-11-26T00:00:00.000Z");
        expect(
            parseLocaleDate({
                value: "26/11/2026",
                locale: "en-GB",
                timeZone: "UTC",
            })?.toISOString(),
        ).toBe("2026-11-26T00:00:00.000Z");
        expect(
            parseLocaleDate({
                value: "11/26/2026",
                locale: "en-US",
                timeZone: "Asia/Kolkata",
            })?.toISOString(),
        ).toBe("2026-11-25T18:30:00.000Z");
        expect(
            parseLocaleDate({
                value: "02/30/2026",
                locale: "en-US",
                timeZone: "UTC",
            }),
        ).toBeUndefined();
        expect(parseLocaleDate("11/26/2026")?.getTime()).toBe(
            parseLocaleDate({
                value: "11/26/2026",
                timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
            })?.getTime(),
        );
        expect(
            parseLocaleDate({
                value: "11/26/2026",
                locale: "en-US",
            })?.getTime(),
        ).toBe(
            parseLocaleDate({
                value: "11/26/2026",
                locale: "en-US",
                timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
            })?.getTime(),
        );
    });

    it("reads what Intl writes for several locales", () => {
        for (const locale of ["en-US", "en-GB", "de", "ja", "bg", "ar-EG"]) {
            const text = new Intl.DateTimeFormat(locale, {
                timeZone: "UTC",
                calendar: "gregory",
                year: "numeric",
                month: "2-digit",
                day: "2-digit",
            }).format(new Date("2026-11-26T00:00:00Z"));
            expect(
                parseLocaleDate({
                    value: text,
                    locale,
                    timeZone: "UTC",
                })?.toISOString(),
            ).toBe("2026-11-26T00:00:00.000Z");
        }
    });

    it("reads Arabic-Indic digits, a Bulgarian suffix, and a year from 1000", () => {
        expect(
            parseLocaleDate({
                value: "٢٦‏/١١‏/٢٠٢٦",
                locale: "ar-EG",
                timeZone: "UTC",
            })?.toISOString(),
        ).toBe("2026-11-26T00:00:00.000Z");
        expect(
            parseLocaleDate({
                value: "26.11.2026 г.",
                locale: "bg",
                timeZone: "UTC",
            })?.toISOString(),
        ).toBe("2026-11-26T00:00:00.000Z");
        expect(
            parseLocaleDate({
                value: "26.11.2026",
                locale: "bg",
                timeZone: "UTC",
            })?.toISOString(),
        ).toBe("2026-11-26T00:00:00.000Z");
        expect(
            parseLocaleDate({
                value: "11/26/1000",
                locale: "en-US",
                timeZone: "UTC",
            })?.toISOString(),
        ).toBe("1000-11-26T00:00:00.000Z");
        expect(
            parseLocaleDate({
                value: "11/26/0044",
                locale: "en-US",
                timeZone: "UTC",
            }),
        ).toBeUndefined();
    });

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
                    timeZone: "+00:00",
                })?.toISOString();
            expect(read("2026年11月5日")).toBe("2026-11-05T00:00:00.000Z");
            expect(read("2026年11月5")).toBe("2026-11-05T00:00:00.000Z");
            expect(read("2026115")).toBeUndefined();
            expect(read("2026年11月5日 extra")).toBeUndefined();
        } finally {
            spy.mockRestore();
        }

        const incomplete = vi
            .spyOn(Intl.DateTimeFormat.prototype, "formatToParts")
            .mockReturnValue([{ type: "literal", value: "x" }]);
        try {
            expect(
                parseLocaleDate({
                    value: "x",
                    locale: "ja",
                    timeZone: "+00:00",
                }),
            ).toBeUndefined();
        } finally {
            incomplete.mockRestore();
        }

        const separated = vi
            .spyOn(Intl.DateTimeFormat.prototype, "formatToParts")
            .mockReturnValue([
                { type: "year", value: "2000" },
                { type: "literal", value: "/" },
                { type: "month", value: "11" },
                { type: "literal", value: "/" },
                { type: "day", value: "26" },
            ]);
        try {
            expect(
                parseLocaleDate({
                    value: "2000/11/26",
                    locale: "en-US",
                    timeZone: "+00:00",
                })?.toISOString(),
            ).toBe("2000-11-26T00:00:00.000Z");
            expect(
                parseLocaleDate({
                    value: "20001126",
                    locale: "en-US",
                    timeZone: "+00:00",
                }),
            ).toBeUndefined();
        } finally {
            separated.mockRestore();
        }
    });

    it("returns undefined for unmatched text, a bad locale, or a bad zone", () => {
        expect(
            parseLocaleDate({ value: "nope", timeZone: "UTC" }),
        ).toBeUndefined();
        expect(
            parseLocaleDate({
                value: "1e1/1e1/2026",
                locale: "en-US",
                timeZone: "UTC",
            }),
        ).toBeUndefined();
        expect(
            parseLocaleDate({
                value: "nope",
                locale: "not a tag",
                timeZone: "UTC",
            }),
        ).toBeUndefined();
        expect(
            parseLocaleDate({ value: "nope", timeZone: "Mars/Base" }),
        ).toBeUndefined();
    });

    it("fails fast on a long hostile input", () => {
        const started = Date.now();
        expect(
            parseLocaleDate({
                value: "/".repeat(50_000),
                locale: "en-US",
                timeZone: "UTC",
            }),
        ).toBeUndefined();
        expect(
            parseLocaleDate({
                value: `${" ".repeat(25_000)}${"1".repeat(25_000)}`,
                locale: "en-US",
                timeZone: "UTC",
            }),
        ).toBeUndefined();
        expect(Date.now() - started).toBeLessThan(3_000);
    });

    it("does not mutate a frozen arguments object", () => {
        const input = Object.freeze({
            value: "11/26/2026",
            locale: "en-US",
            timeZone: "UTC",
        });
        expect(parseLocaleDate(input)?.toISOString()).toBe(
            "2026-11-26T00:00:00.000Z",
        );
        expect(input).toEqual({
            value: "11/26/2026",
            locale: "en-US",
            timeZone: "UTC",
        });
    });

    // Maltese writes 05/01/2035 with two digits and 1/5/2035 without a zero.
    it.each([
        { locale: "mt-MT", value: "05/01/2026" },
        { locale: "so", value: "5/1/2026" },
        { locale: "ug", value: "2026-01-05" },
    ])(
        "gives undefined for $value, which $locale reads as two dates",
        ({ locale, value }) => {
            expect(
                parseLocaleDate({ value, locale, timeZone: "UTC" }),
            ).toBeUndefined();
        },
    );

    it.each([
        { locale: "mt-MT", value: "26/01/2026", expected: "2026-01-26" },
        { locale: "mt-MT", value: "1/26/2026", expected: "2026-01-26" },
        { locale: "mt-MT", value: "03/03/2026", expected: "2026-03-03" },
        { locale: "ug", value: "2026-26-01", expected: "2026-01-26" },
        { locale: "ki", value: "05/01/2026", expected: "2026-01-05" },
        { locale: "ki", value: "2026-01-05", expected: "2026-01-05" },
    ])(
        "reads $value in $locale, which only one order reads as a date",
        ({ locale, value, expected }) => {
            expect(
                parseLocaleDate({
                    value,
                    locale,
                    timeZone: "UTC",
                })?.toISOString(),
            ).toBe(`${expected}T00:00:00.000Z`);
        },
    );

    it.each([
        "mt",
        "so",
        "sbp",
        "ug",
        "en-US",
        "de",
        "ja",
        "fa-u-ca-gregory-nu-latn",
    ])("reads back what Intl writes in %s", (locale) => {
        const format = new Intl.DateTimeFormat(locale, {
            timeZone: "UTC",
            calendar: "gregory",
        });
        expect(
            parseLocaleDate({
                value: format.format(Date.UTC(2035, 3, 23)),
                locale,
                timeZone: "UTC",
            })?.toISOString(),
        ).toBe("2035-04-23T00:00:00.000Z");
    });
});

describe("parseLocaleDate and the calendar of the locale", () => {
    it.each(["th-TH", "fa-IR", "en-US-u-ca-buddhist"])(
        "does not read a year of %s as Gregorian",
        (locale) => {
            expect(
                parseLocaleDate({
                    value: "11/11/2569",
                    locale,
                    timeZone: "UTC",
                }),
            ).toBeUndefined();
        },
    );

    it.each(["th-TH-u-ca-gregory", "en-US-u-ca-iso8601"])(
        "reads Gregorian text for %s",
        (locale) => {
            expect(
                parseLocaleDate({
                    value: "11/11/2026",
                    locale,
                    timeZone: "UTC",
                })?.toISOString(),
            ).toBe("2026-11-11T00:00:00.000Z");
        },
    );
});
