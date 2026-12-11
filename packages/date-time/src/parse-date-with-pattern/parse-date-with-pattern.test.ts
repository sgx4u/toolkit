import { describe, expect, it, vi } from "vitest";
import {
    formatDate,
    matchesDatePattern,
    parseDateWithPattern,
} from "../index.js";

describe("parseDateWithPattern", () => {
    it("round-trips a padded numeric pattern and rejects an impossible day", () => {
        const pattern = "yyyy-MM-dd HH:mm:ss.SSS";
        const instant = new Date("2026-11-26T03:30:15.250Z");
        const text = formatDate({ date: instant, pattern, timeZone: "UTC" });
        expect(text).toBeDefined();
        expect(
            parseDateWithPattern({
                value: text!,
                pattern: pattern,
                ...{
                    timeZone: "UTC",
                },
            })?.toISOString(),
        ).toBe(instant.toISOString());
        expect(
            matchesDatePattern({ value: "2026-11-26", pattern: "yyyy-MM-dd" }),
        ).toBe(true);
        expect(
            parseDateWithPattern({
                value: "2026-02-30",
                pattern: "yyyy-MM-dd",
                ...{
                    timeZone: "UTC",
                },
            }),
        ).toBeUndefined();
        expect(() =>
            parseDateWithPattern({ value: "2026", pattern: "QQQQQ" }),
        ).toThrow(RangeError);
        expect(
            parseDateWithPattern({
                value: "November 26, 2026",
                pattern: "MMMM d, yyyy",
                timeZone: "UTC",
                locale: "en-US",
            })?.toISOString(),
        ).toBe("2026-11-26T00:00:00.000Z");
        expect(
            parseDateWithPattern({
                value: "Thursday",
                pattern: "EEEE",
                ...{
                    timeZone: "UTC",
                    locale: "en-US",
                    referenceDate: "2026-11-26T00:00:00Z",
                },
            })?.toISOString(),
        ).toBe("2026-11-26T00:00:00.000Z");
        expect(
            parseDateWithPattern({
                value: "3:30 PM",
                pattern: "h:mm a",
                ...{
                    timeZone: "UTC",
                    locale: "en-US",
                    referenceDate: "2026-11-26T00:00:00Z",
                },
            })?.toISOString(),
        ).toBe("2026-11-26T15:30:00.000Z");
    });
});

describe("parseDateWithPattern argument types, defaults, and rejected wall times", () => {
    it("throws a TypeError when value or pattern is not a string", () => {
        expect(() =>
            parseDateWithPattern({ value: 5 as never, pattern: "yyyy" }),
        ).toThrow(TypeError);
        expect(() =>
            parseDateWithPattern({ value: "2026", pattern: 5 as never }),
        ).toThrow(TypeError);
    });

    it("returns undefined when referenceDate is not a date", () => {
        expect(
            parseDateWithPattern({
                value: "2026",
                pattern: "yyyy",
                referenceDate: "nope",
                timeZone: "UTC",
            }),
        ).toBeUndefined();
    });

    it("takes missing date fields from referenceDate and zeroes the time", () => {
        expect(
            parseDateWithPattern({
                value: "2026",
                pattern: "yyyy",
                referenceDate: "2030-06-15T12:00:00Z",
                timeZone: "UTC",
            })?.toISOString(),
        ).toBe("2026-06-15T00:00:00.000Z");
    });

    it("takes the year from the system clock when no referenceDate is given", () => {
        vi.useFakeTimers();
        vi.setSystemTime(new Date("2031-06-15T12:00:00Z"));
        try {
            expect(
                parseDateWithPattern({
                    value: "07-04",
                    pattern: "MM-dd",
                    timeZone: "UTC",
                })?.toISOString(),
            ).toBe("2031-07-04T00:00:00.000Z");
        } finally {
            vi.useRealTimers();
        }
    });

    it("returns undefined for a skipped wall time when disambiguation rejects it", () => {
        expect(
            parseDateWithPattern({
                value: "2024-03-10 02:30",
                pattern: "yyyy-MM-dd HH:mm",
                timeZone: "America/New_York",
                disambiguation: "reject",
            }),
        ).toBeUndefined();
    });
});

describe("parseDateWithPattern locale lists", () => {
    it("throws a TypeError when a locale in the list is not a string", () => {
        expect(() =>
            parseDateWithPattern({
                value: "2026",
                pattern: "yyyy",
                locale: ["en", 5] as never,
            }),
        ).toThrow(TypeError);
    });

    it("throws a TypeError for an empty locale list", () => {
        expect(() =>
            parseDateWithPattern({
                value: "2026",
                pattern: "yyyy",
                locale: [],
            }),
        ).toThrow(TypeError);
    });
});

describe("parseDateWithPattern tokens and mismatches", () => {
    const referenceDate = "2026-06-15T12:00:00Z";

    it.each([
        {
            scenario: "a two-digit year",
            value: "26-11-26",
            pattern: "yy-MM-dd",
            expected: "2026-11-26T00:00:00.000Z",
        },
        {
            scenario: "tenths of a second",
            value: "2026-11-26 10:20:30.5",
            pattern: "yyyy-MM-dd HH:mm:ss.S",
            expected: "2026-11-26T10:20:30.500Z",
        },
        {
            scenario: "hundredths of a second",
            value: "2026-11-26 10:20:30.25",
            pattern: "yyyy-MM-dd HH:mm:ss.SS",
            expected: "2026-11-26T10:20:30.250Z",
        },
        {
            scenario: "a morning hour on a twelve-hour clock",
            value: "3:05 am",
            pattern: "h:mm a",
            expected: "2026-06-15T03:05:00.000Z",
        },
        {
            scenario: "an afternoon hour on a twelve-hour clock",
            value: "3:05 pm",
            pattern: "h:mm a",
            expected: "2026-06-15T15:05:00.000Z",
        },
        {
            scenario: "hour twenty-four as midnight",
            value: "24:30",
            pattern: "kk:mm",
            expected: "2026-06-15T00:30:00.000Z",
        },
        {
            scenario: "a one-based hour below twenty-four",
            value: "05:30",
            pattern: "kk:mm",
            expected: "2026-06-15T05:30:00.000Z",
        },
        {
            scenario: "a narrow month name",
            value: "N 5, 2026",
            pattern: "MMMMM d, yyyy",
            expected: "2026-11-05T00:00:00.000Z",
        },
        {
            scenario: "a short weekday name",
            value: "Thu 2026-11-26",
            pattern: "EEE yyyy-MM-dd",
            expected: "2026-11-26T00:00:00.000Z",
        },
        {
            scenario: "a narrow weekday name shared by two days",
            value: "T 2026-11-24",
            pattern: "EEEEE yyyy-MM-dd",
            expected: "2026-11-24T00:00:00.000Z",
        },
        {
            scenario: "a narrow weekday name that is unique",
            value: "W 2026-11-25",
            pattern: "EEEEE yyyy-MM-dd",
            expected: "2026-11-25T00:00:00.000Z",
        },
        {
            scenario: "the common era",
            value: "2026-11-26 AD",
            pattern: "yyyy-MM-dd G",
            expected: "2026-11-26T00:00:00.000Z",
        },
        {
            scenario: "the long common era",
            value: "2026-11-26 Anno Domini",
            pattern: "yyyy-MM-dd GGGG",
            expected: "2026-11-26T00:00:00.000Z",
        },
        {
            scenario: "before the common era",
            value: "0044-03-15 BC",
            pattern: "yyyy-MM-dd G",
            expected: "-000043-03-15T00:00:00.000Z",
        },
        {
            scenario: "the long before-common-era name",
            value: "0044-03-15 Before Christ",
            pattern: "yyyy-MM-dd GGGG",
            expected: "-000043-03-15T00:00:00.000Z",
        },
        {
            scenario: "year zero before the common era",
            value: "0000-03-15 BC",
            pattern: "yyyy-MM-dd G",
            expected: "0000-03-15T00:00:00.000Z",
        },
    ])("reads $scenario", ({ value, pattern, expected }) => {
        expect(
            parseDateWithPattern({
                value,
                pattern,
                referenceDate,
                timeZone: "UTC",
                locale: "en-US",
            })?.toISOString(),
        ).toBe(expected);
    });

    it.each([
        {
            scenario: "a literal that does not match",
            value: "2026/11/26",
            pattern: "yyyy-MM-dd",
        },
        {
            scenario: "a weekday that is not on that date",
            value: "Monday 2026-11-26",
            pattern: "EEEE yyyy-MM-dd",
        },
        {
            scenario: "digits where a name belongs",
            value: "2026",
            pattern: "EEEE",
        },
        {
            scenario: "an hour past twelve on a twelve-hour clock",
            value: "13",
            pattern: "h",
        },
        {
            scenario: "hour zero on a one-based clock",
            value: "00:15",
            pattern: "kk:mm",
        },
    ])("returns undefined for $scenario", ({ value, pattern }) => {
        expect(
            parseDateWithPattern({
                value,
                pattern,
                referenceDate,
                timeZone: "UTC",
                locale: "en-US",
            }),
        ).toBeUndefined();
    });
});

describe("parseDateWithPattern short month names", () => {
    it("reads a three-letter month name", () => {
        expect(
            parseDateWithPattern({
                value: "Nov 26, 2026",
                pattern: "MMM d, yyyy",
                timeZone: "UTC",
                locale: "en-US",
            })?.toISOString(),
        ).toBe("2026-11-26T00:00:00.000Z");
    });
});
