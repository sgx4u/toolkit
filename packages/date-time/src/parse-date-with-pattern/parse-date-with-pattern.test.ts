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

describe("parseDateWithPattern options, tokens, and round trips", () => {
    const base = { timeZone: "UTC", locale: "en-US" } as const;
    const referenceDate = "2026-06-15T00:00:00Z";
    const read = (value: string, pattern: string) =>
        parseDateWithPattern({
            value,
            pattern,
            referenceDate,
            ...base,
        })?.toISOString();

    it("reports a bad disambiguation even when the text does not match", () => {
        expect(() =>
            parseDateWithPattern({
                value: "nope",
                pattern: "yyyy-MM-dd",
                disambiguation: "sometimes" as never,
                ...base,
            }),
        ).toThrow(
            'parseDateWithPattern: expected "disambiguation" to be "compatible", "earlier", "later", or "reject", but received "sometimes".',
        );
    });

    it("reports a bad option before an unusable reference date", () => {
        expect(() =>
            parseDateWithPattern({
                value: "2026",
                pattern: "yyyy",
                referenceDate: "nope",
                locale: "not a tag",
                timeZone: "UTC",
            }),
        ).toThrow(RangeError);
        expect(() =>
            parseDateWithPattern({
                value: "2026",
                pattern: "yyyy QQQ",
                referenceDate: "nope",
                ...base,
            }),
        ).toThrow(RangeError);
    });

    it.each([
        "yy",
        "Q",
        "QQQ",
        "Y",
        "YYYY",
        "w",
        "D",
        "DDD",
        "e",
        "X",
        "XXX",
        "x",
        "O",
        "z",
        "VV",
    ])("throws a RangeError naming the pattern for the token %s", (token) => {
        const pattern = `yyyy ${token}`;

        expect(() => read("2026 1", pattern)).toThrow(
            `parseDateWithPattern: expected "pattern" to be a pattern of readable tokens (${JSON.stringify(token)} is not), but received ${JSON.stringify(pattern)}.`,
        );
    });

    it("reads hour 0 on the 0 through 11 clock", () => {
        expect(read("0:30 AM", "K:mm a")).toBe("2026-06-15T00:30:00.000Z");
        expect(read("11:30 PM", "KK:mm a")).toBe("2026-06-15T23:30:00.000Z");
        expect(read("12:30 PM", "K:mm a")).toBeUndefined();
        expect(read("0:30 AM", "h:mm a")).toBeUndefined();
    });

    it("shares digits between unpadded numeric tokens", () => {
        expect(read("930", "Hmm")).toBe("2026-06-15T09:30:00.000Z");
        expect(read("2130", "Hmm")).toBe("2026-06-15T21:30:00.000Z");
        expect(read("20261126", "yyyyMd")).toBe("2026-11-26T00:00:00.000Z");
        expect(read("2026112", "yyyyMd")).toBe("2026-11-02T00:00:00.000Z");
        expect(read("1:2:3", "H:m:s")).toBe("2026-06-15T01:02:03.000Z");
        expect(read("123", "H")).toBeUndefined();
    });

    it("reads a fraction of a second at exactly its width", () => {
        expect(read("5", "S")).toBe("2026-06-15T00:00:00.500Z");
        expect(read("57", "SS")).toBe("2026-06-15T00:00:00.570Z");
        expect(read("057", "SSS")).toBe("2026-06-15T00:00:00.057Z");
        expect(read("0575", "SSS")).toBeUndefined();
    });

    it("rejects a narrow name that fits more than one value", () => {
        expect(read("J 5, 2026", "MMMMM d, yyyy")).toBeUndefined();
        expect(read("F 5, 2026", "MMMMM d, yyyy")).toBe(
            "2026-02-05T00:00:00.000Z",
        );
        expect(read("T 2026-11-24", "EEEEE yyyy-MM-dd")).toBeUndefined();
        expect(read("W 2026-11-25", "EEEEE yyyy-MM-dd")).toBe(
            "2026-11-25T00:00:00.000Z",
        );
    });

    it("reads the year of the era and signed years", () => {
        expect(read("BC 5", "G y")).toBe("-000004-06-15T00:00:00.000Z");
        expect(read("-4", "y")).toBe("-000004-06-15T00:00:00.000Z");
        expect(read("-0004-03-05", "yyyy-MM-dd")).toBe(
            "-000004-03-05T00:00:00.000Z",
        );
        expect(read("12345-03-05", "yyyy-MM-dd")).toBe(
            "+012345-03-05T00:00:00.000Z",
        );
    });

    it("uses the Gregorian calendar for names", () => {
        expect(
            parseDateWithPattern({
                value: "26 พฤศจิกายน 2026",
                pattern: "d MMMM yyyy",
                timeZone: "UTC",
                locale: "th-TH",
            })?.toISOString(),
        ).toBe("2026-11-26T00:00:00.000Z");
    });

    it("returns undefined for a result outside the Date range", () => {
        expect(read("275760-09-14", "yyyy-MM-dd")).toBeUndefined();
        expect(read("275759-09-14", "yyyy-MM-dd")).toBe(
            "+275759-09-14T00:00:00.000Z",
        );
    });
});

describe("parseDateWithPattern repeated unpadded tokens", () => {
    it("fails fast when many numeric tokens share too few digits", () => {
        const started = Date.now();

        expect(
            parseDateWithPattern({
                value: `${"9".repeat(40)}x`,
                pattern: "dM".repeat(16),
                timeZone: "UTC",
            }),
        ).toBeUndefined();
        expect(Date.now() - started).toBeLessThan(1000);
    });
});

describe("parseDateWithPattern with a name that starts another name", () => {
    it.each([1, 10, 11, 12])("reads Vietnamese month %i", (month) => {
        // "tháng 1" is the start of "tháng 10".
        expect(
            parseDateWithPattern({
                value: `05 tháng ${String(month)} 2026`,
                pattern: "dd MMMM yyyy",
                locale: "vi",
                timeZone: "UTC",
            })?.toISOString(),
        ).toBe(new Date(Date.UTC(2026, month - 1, 5)).toISOString());
    });
});
