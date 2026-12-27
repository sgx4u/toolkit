import { describe, expect, it } from "vitest";
import { formatDate } from "./format-date.js";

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
        expect(
            formatDate({
                date: "2026-11-26T00:00:00Z",
                pattern: "MMMM",
                timeZone: "UTC",
                locale: "en-US",
            }),
        ).toBe("November");
    });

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

    it.each([
        ["yy", "26"],
        ["Q QQ QQQ", "4 04 Q4"],
        ["QQQQ", "4th quarter"],
        ["M L MM LL", "11 11 11 11"],
        ["w ww", "48 48"],
        ["D DDD", "330 330"],
        ["e ee", "5 05"],
        ["K KK", "1 01"],
        ["k kk", "13 13"],
    ])("writes the tokens %s", (pattern, expected) => {
        expect(
            formatDate({
                date: "2026-11-26T13:05:00Z",
                pattern,
                timeZone: "UTC",
                locale: "en-US",
            }),
        ).toBe(expected);
    });

    it("writes Gregorian names and Latin digits", () => {
        expect(
            formatDate({
                date: "2026-11-26T09:05:07.123Z",
                pattern: "d MMMM yyyy EEEE G",
                locale: "th-TH",
                timeZone: "UTC",
            }),
        ).toBe("26 พฤศจิกายน 2026 วันพฤหัสบดี ค.ศ.");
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
        expect(formatDate({ date: bc, pattern: "y", timeZone: "UTC" })).toBe(
            "-4",
        );
    });

    it("writes the ISO offset tokens with CLDR minutes", () => {
        const date = "2026-11-26T09:05:07.123Z";
        const pattern = "X XX XXX x xx xxx";
        expect(formatDate({ date, pattern, timeZone: "Asia/Kolkata" })).toBe(
            "+0530 +0530 +05:30 +0530 +0530 +05:30",
        );
        expect(formatDate({ date, pattern, timeZone: "UTC" })).toBe(
            "Z Z Z +00 +0000 +00:00",
        );
    });

    it("writes M as the name inside a date and L as the name on its own", () => {
        const format = (pattern: string, locale: string) =>
            formatDate({
                date: "2024-05-05T00:00:00Z",
                pattern,
                locale,
                timeZone: "UTC",
            });
        expect(format("d MMMM yyyy", "ru")).toBe("5 мая 2024");
        expect(format("LLLL yyyy", "ru")).toBe("май 2024");
        expect(format("yyyy''MM", "en-US")).toBe("2024'05");
    });

    it("writes ISO weeks in every locale", () => {
        for (const locale of ["en-US", "en-GB"]) {
            expect(
                formatDate({
                    date: "2027-01-01T00:00:00Z",
                    pattern: "ww YYYY yyyy",
                    locale,
                    timeZone: "UTC",
                }),
            ).toBe("53 2026 2027");
        }
    });

    it("writes one to three digits of the milliseconds", () => {
        expect(
            formatDate({
                date: "2026-11-26T12:00:00.123Z",
                pattern: "S SS SSS",
                timeZone: "UTC",
            }),
        ).toBe("1 12 123");
    });

    it("writes a month name that has a number in it", () => {
        expect(
            formatDate({
                date: "2026-11-26T12:00:00Z",
                pattern: "MMMM",
                locale: "ja",
                timeZone: "UTC",
            }),
        ).toBe("11月");
    });

    it("returns undefined for an unusable date, pattern, locale, or zone", () => {
        expect(
            formatDate({
                date: "nope",
                pattern: "yyyy-MM-dd",
                timeZone: "UTC",
            }),
        ).toBeUndefined();
        expect(
            formatDate({
                date: "2026-11-26T00:00:00Z",
                pattern: "yyyy-QQQQQ",
                timeZone: "UTC",
            }),
        ).toBeUndefined();
        expect(
            formatDate({
                date: "2026-11-26T00:00:00Z",
                pattern: "yyyy",
                locale: "not a tag",
                timeZone: "UTC",
            }),
        ).toBeUndefined();
        expect(
            formatDate({
                date: "2026-11-26T00:00:00Z",
                pattern: "yyyy",
                timeZone: "Mars/Base",
            }),
        ).toBeUndefined();
    });

    it("does not mutate a frozen arguments object or a Date", () => {
        const date = new Date("2026-11-26T00:00:00Z");
        const time = date.getTime();
        const input = Object.freeze({
            date,
            pattern: "yyyy-MM-dd",
            timeZone: "UTC",
        });
        expect(formatDate(input)).toBe("2026-11-26");
        expect(date.getTime()).toBe(time);
        expect(input).toEqual({
            date,
            pattern: "yyyy-MM-dd",
            timeZone: "UTC",
        });
    });
});

describe("formatDate documented tokens", () => {
    it("writes quarters in English in every locale", () => {
        expect(
            formatDate({
                date: "2026-11-26T00:00:00Z",
                pattern: "QQQ QQQQ",
                locale: "fr",
                timeZone: "UTC",
            }),
        ).toBe("Q4 4th quarter");
    });

    it("rounds an offset with seconds for X and x and keeps it for O", () => {
        expect(
            formatDate({
                date: "1800-01-01T00:00:00Z",
                pattern: "XXX xx O",
                timeZone: "America/New_York",
            }),
        ).toBe("-04:56 -0456 GMT-4:56:02");
    });
});
