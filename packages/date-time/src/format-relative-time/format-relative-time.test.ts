import { describe, expect, it, vi } from "vitest";
import {
    formatRelativeCalendarDay,
    formatRelativeTime,
    getRelativeTimeParts,
} from "../index.js";

describe("relative time", () => {
    it("picks a unit and formats it", () => {
        expect(
            getRelativeTimeParts({
                date: "2026-01-01T03:00:00Z",
                now: "2026-01-01T00:00:00Z",
            }),
        ).toEqual({ value: 3, unit: "hour" });
        expect(
            formatRelativeTime({
                date: "2026-01-04T00:00:00Z",
                now: "2026-01-01T00:00:00Z",
                locale: "en",
            }),
        ).toBe("in 3 days");
        const yesterday = formatRelativeCalendarDay({
            date: "2026-01-01T17:00:00Z",
            now: "2026-01-02T12:00:00Z",
            timeZone: "UTC",
            locale: "en",
        });
        expect(yesterday?.startsWith("Yesterday at ")).toBe(true);
    });
});

describe("formatRelativeTime", () => {
    const now = "2026-01-15T12:00:00Z";

    it.each([
        {
            scenario: "30 seconds ahead",
            date: "2026-01-15T12:00:30Z",
            expected: "in 30 seconds",
        },
        { scenario: "the same instant", date: now, expected: "now" },
        {
            scenario: "3 minutes ago",
            date: "2026-01-15T11:57:00Z",
            expected: "3 minutes ago",
        },
        {
            scenario: "3 hours ahead",
            date: "2026-01-15T15:00:00Z",
            expected: "in 3 hours",
        },
        {
            scenario: "exactly one day ahead",
            date: "2026-01-16T12:00:00Z",
            expected: "tomorrow",
        },
        {
            scenario: "two weeks ahead",
            date: "2026-01-29T12:00:00Z",
            expected: "in 14 days",
        },
        {
            scenario: "three months ahead",
            date: "2026-04-15T12:00:00Z",
            expected: "in 3 months",
        },
        {
            scenario: "two years ago",
            date: "2024-01-15T12:00:00Z",
            expected: "2 years ago",
        },
    ])("picks the unit for $scenario", ({ date, expected }) => {
        expect(formatRelativeTime({ date, now, locale: "en" })).toBe(expected);
    });

    it("writes numbers instead of words when numeric is always", () => {
        expect(
            formatRelativeTime({
                date: "2026-01-14T12:00:00Z",
                now,
                locale: "en",
                numeric: "always",
            }),
        ).toBe("1 day ago");
    });

    it.each([
        { style: "long" as const, expected: "in 3 days" },
        { style: "short" as const, expected: "in 3 days" },
        { style: "narrow" as const, expected: "in 3d" },
    ])(
        "formats three days ahead in the $style style",
        ({ style, expected }) => {
            expect(
                formatRelativeTime({
                    date: "2026-01-18T12:00:00Z",
                    now,
                    locale: "en",
                    style,
                }),
            ).toBe(expected);
        },
    );

    it("forces the unit and does not roll it up", () => {
        expect(
            formatRelativeTime({
                date: "2026-01-16T12:00:00Z",
                now,
                locale: "en",
                unit: "hour",
            }),
        ).toBe("in 24 hours");
    });

    it("formats milliseconds as a unit value because relative time has no millisecond unit", () => {
        expect(
            formatRelativeTime({
                date: "2026-01-15T12:00:00.500Z",
                now,
                locale: "en",
                unit: "millisecond",
            }),
        ).toBe("500 milliseconds");
        expect(
            formatRelativeTime({
                date: "2026-01-15T12:00:00.500Z",
                now,
                locale: "en",
                unit: "millisecond",
                style: "short",
            }),
        ).toBe("500 ms");
    });

    it("follows the locale", () => {
        expect(
            formatRelativeTime({
                date: "2026-01-18T12:00:00Z",
                now,
                locale: "de",
            }),
        ).toBe("in 3 Tagen");
    });

    it("returns undefined for an unusable date or now", () => {
        expect(formatRelativeTime({ date: "nope", now })).toBeUndefined();
        expect(formatRelativeTime({ date: now, now: "nope" })).toBeUndefined();
    });

    it.each([
        { scenario: "style", options: { style: "wide" } },
        { scenario: "numeric", options: { numeric: "sometimes" } },
        { scenario: "unit", options: { unit: "fortnight" } },
    ])("throws a RangeError for an unknown $scenario", ({ options }) => {
        expect(() =>
            formatRelativeTime({ date: now, now, ...options } as never),
        ).toThrow(RangeError);
    });
});

describe("formatRelativeTime current time", () => {
    it("uses the system clock when now is omitted", () => {
        vi.useFakeTimers();
        vi.setSystemTime(new Date("2026-11-26T10:00:00Z"));
        try {
            expect(
                formatRelativeTime({
                    date: "2026-11-26T12:00:00Z",
                    unit: "hour",
                    locale: "en",
                }),
            ).toBe("in 2 hours");
        } finally {
            vi.useRealTimers();
        }
    });
});

describe("formatRelativeTime locale", () => {
    it("throws a RangeError naming the function for a bad locale", () => {
        expect(() =>
            formatRelativeTime({
                date: "nope",
                locale: "not a tag",
            }),
        ).toThrow('formatRelativeTime: expected "locale"');
    });
});
