import { describe, expect, it } from "vitest";
import { formatDate } from "../index.js";

describe("formatDate", () => {
    it("formats numeric tokens in the zone and keeps quoted text", () => {
        expect(
            formatDate({
                date: "2026-11-25T22:00:00.000Z",
                pattern: "yyyy-MM-dd HH:mm",
                timeZone: "Asia/Kolkata",
            }),
        ).toBe("2026-11-26 03:30");
        expect(
            formatDate({
                date: "2026-11-26T03:30:00.000Z",
                pattern: "'Q'QQ yyyy",
                timeZone: "UTC",
            }),
        ).toBe("Q04 2026");
        expect(
            formatDate({
                date: "2026-11-26T00:00:00.000Z",
                pattern: "XXX",
                timeZone: "UTC",
            }),
        ).toBe("Z");
    });

    it("throws for an unknown token and reads a month name from Intl", () => {
        expect(() =>
            formatDate({
                date: "2026-11-26T00:00:00Z",
                pattern: "yyyy-QQQQQ",
                timeZone: "UTC",
            }),
        ).toThrow(RangeError);
        expect(
            formatDate({
                date: "2026-11-26T00:00:00Z",
                pattern: "MMMM",
                timeZone: "UTC",
                locale: "en-US",
            }),
        ).toBe("November");
    });

    it("returns undefined for an invalid date and throws when pattern is not a string", () => {
        expect(
            formatDate({
                date: "nope",
                pattern: "yyyy-MM-dd",
            }),
        ).toBeUndefined();
        expect(() =>
            formatDate({
                date: "2026-01-01T00:00:00Z",
                pattern: 1 as unknown as string,
            }),
        ).toThrow(TypeError);
    });
});

describe("formatDate quoting, week years, and clock edge cases", () => {
    it.each([
        {
            scenario: "a doubled quote inside quoted text",
            date: "2026-11-26T10:00:00Z",
            pattern: "yyyy 'o''clock'",
            expected: "2026 o'clock",
        },
        {
            scenario: "an unterminated quote",
            date: "2026-11-26T10:00:00Z",
            pattern: "yyyy 'abc",
            expected: "2026 abc",
        },
        {
            scenario: "the short week year at a year boundary",
            date: "2027-01-01T12:00:00Z",
            pattern: "Y",
            expected: "2026",
        },
        {
            scenario: "the padded week year at a year boundary",
            date: "2027-01-01T12:00:00Z",
            pattern: "YYYY",
            expected: "2026",
        },
        {
            scenario: "hour twelve at midnight",
            date: "2026-11-26T00:30:00Z",
            pattern: "h",
            expected: "12",
        },
        {
            scenario: "hour twenty-four at midnight",
            date: "2026-11-26T00:30:00Z",
            pattern: "k",
            expected: "24",
        },
        {
            scenario: "a negative year",
            date: new Date(Date.UTC(-5, 0, 1)),
            pattern: "yyyy",
            expected: "-0005",
        },
        {
            scenario: "the zone name",
            date: "2026-11-26T10:00:00Z",
            pattern: "VV",
            expected: "UTC",
        },
    ])("formats $scenario", ({ date, pattern, expected }) => {
        expect(
            formatDate({ date, pattern, timeZone: "UTC", locale: "en-US" }),
        ).toBe(expected);
    });

    it("numbers the weekday from the first locale in a list", () => {
        expect(
            formatDate({
                date: "2026-11-26T10:00:00Z",
                pattern: "e",
                timeZone: "UTC",
                locale: ["en-US", "de"],
            }),
        ).toBe("5");
    });
});

describe("formatDate locale, calendar, and option order", () => {
    const date = "2026-11-26T09:05:07.123Z";

    it.each([
        {
            locale: "th-TH",
            expected: "26 พฤศจิกายน 2026 วันพฤหัสบดี ค.ศ.",
        },
        { locale: "fa-IR", expected: "26 نوامبر 2026 پنجشنبه م." },
        { locale: "ar-SA", expected: "26 نوفمبر 2026 الخميس م" },
    ])(
        "writes Gregorian names and Latin digits for $locale",
        ({ locale, expected }) => {
            expect(
                formatDate({
                    date,
                    pattern: "d MMMM yyyy EEEE G",
                    locale,
                    timeZone: "UTC",
                }),
            ).toBe(expected);
        },
    );

    it("throws a RangeError for a locale that is not a BCP 47 tag", () => {
        expect(() =>
            formatDate({
                date,
                pattern: "yyyy",
                locale: "not a tag",
                timeZone: "UTC",
            }),
        ).toThrow('formatDate: expected "locale" to be a BCP 47 language tag');
    });

    it("reports a bad pattern even when the date is not usable", () => {
        expect(() =>
            formatDate({ date: "nope", pattern: "yyyy ZZ", timeZone: "UTC" }),
        ).toThrow(RangeError);
        expect(() =>
            formatDate({ date: "nope", pattern: "yyyy", locale: "x y" }),
        ).toThrow(RangeError);
    });

    it("writes the year of the era when the pattern has an era", () => {
        const bc = new Date(Date.UTC(2000, 0, 1)).setUTCFullYear(-4);

        expect(
            formatDate({
                date: bc,
                pattern: "G y",
                locale: "en-US",
                timeZone: "UTC",
            }),
        ).toBe("BC 5");
        expect(
            formatDate({
                date: bc,
                pattern: "yyyy GGGG",
                locale: "en-US",
                timeZone: "UTC",
            }),
        ).toBe("0005 Before Christ");
        expect(formatDate({ date: bc, pattern: "y", timeZone: "UTC" })).toBe(
            "-4",
        );
    });

    it("writes the ISO offset tokens with CLDR minutes", () => {
        const pattern = "X XX XXX x xx xxx";

        expect(formatDate({ date, pattern, timeZone: "Asia/Kolkata" })).toBe(
            "+0530 +0530 +05:30 +0530 +0530 +05:30",
        );
        expect(formatDate({ date, pattern, timeZone: "UTC" })).toBe(
            "Z Z Z +00 +0000 +00:00",
        );
        expect(
            formatDate({ date, pattern, timeZone: "America/New_York" }),
        ).toBe("-05 -0500 -05:00 -05 -0500 -05:00");
    });
});
