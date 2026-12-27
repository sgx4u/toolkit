import { describe, expect, it, vi } from "vitest";
import { formatRelativeTime } from "./format-relative-time.js";

describe("formatRelativeTime", () => {
    const now = "2026-01-15T12:00:00Z";

    it("picks a unit and formats it", () => {
        expect(
            formatRelativeTime({
                date: "2026-01-04T00:00:00Z",
                now: "2026-01-01T00:00:00Z",
                locale: "en",
            }),
        ).toBe("in 3 days");
        expect(
            formatRelativeTime({
                date: "2026-01-01T03:00:00Z",
                now: "2026-01-01T00:00:00Z",
                locale: "en",
                unit: "hour",
            }),
        ).toBe("in 3 hours");
        expect(
            formatRelativeTime({
                date: "2026-01-18T12:00:00Z",
                now,
                locale: "en",
                style: "narrow",
            }),
        ).toBe("in 3d");
        expect(
            formatRelativeTime({
                date: "2026-01-14T12:00:00Z",
                now,
                locale: "en",
                numeric: "always",
            }),
        ).toBe("1 day ago");
        expect(
            formatRelativeTime({
                date: "2026-01-15T12:00:00.500Z",
                now,
                locale: "en",
                unit: "millisecond",
            }),
        ).toBe("500 milliseconds");
        expect(formatRelativeTime("2026-01-18T12:00:00Z")).toBe(
            formatRelativeTime({ date: "2026-01-18T12:00:00Z" }),
        );
    });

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

    it("reads a date-only string in the zone", () => {
        expect(
            formatRelativeTime({
                date: "2026-01-03",
                now: "2026-01-03T02:00:00Z",
                unit: "hour",
                locale: "en",
                timeZone: "America/New_York",
            }),
        ).toBe("in 3 hours");
    });

    it("returns undefined for an unusable date, locale, or zone", () => {
        expect(formatRelativeTime({ date: "nope", now })).toBeUndefined();
        expect(
            formatRelativeTime({
                date: now,
                now,
                locale: "not a tag",
            }),
        ).toBeUndefined();
        expect(
            formatRelativeTime({
                date: now,
                now,
                timeZone: "Not/AZone",
            }),
        ).toBeUndefined();
        expect(formatRelativeTime({ date: now, now: "nope" })).toBeUndefined();
    });

    it("does not mutate a frozen arguments object or a Date", () => {
        const date = new Date("2026-01-18T12:00:00Z");
        const time = date.getTime();
        const input = Object.freeze({
            date,
            now,
            locale: "en",
        });
        expect(formatRelativeTime(input)).toBe("in 3 days");
        expect(date.getTime()).toBe(time);
    });

    it("writes no difference as now", () => {
        expect(formatRelativeTime({ date: now, now, locale: "en" })).toBe(
            "now",
        );
    });
});

describe("formatRelativeTime words agree with the calendar", () => {
    const options = { timeZone: "UTC", locale: "en" };

    it.each([
        // 22.5 hours apart on one day, and 25 hours apart over two days.
        ["2026-12-27T23:00Z", "2026-12-27T00:30Z", "auto", "today"],
        ["2026-12-27T23:00Z", "2026-12-29T00:00Z", "auto", "in 1 day"],
        ["2026-12-29T00:00Z", "2026-12-27T23:00Z", "auto", "1 day ago"],
        ["2026-12-01T00:00Z", "2026-12-28T00:00Z", "auto", "this month"],
        ["2026-01-01T00:00Z", "2026-12-15T00:00Z", "auto", "this year"],
        ["2026-12-27T23:00Z", "2026-12-28T01:00Z", "day", "tomorrow"],
        ["2026-12-28T01:00Z", "2026-12-27T23:00Z", "day", "yesterday"],
        ["2026-12-21T00:00Z", "2026-12-25T00:00Z", "week", "this week"],
        ["2026-01-01T00:00Z", "2026-08-01T00:00Z", "year", "this year"],
        ["2026-02-01T00:00Z", "2026-03-25T00:00Z", "quarter", "this quarter"],
        ["2026-12-27T12:00Z", "2026-12-28T12:00Z", "auto", "tomorrow"],
        ["2026-12-27T12:00Z", "2026-12-26T12:00Z", "auto", "yesterday"],
        ["2026-11-15T00:00Z", "2026-12-15T00:00Z", "auto", "next month"],
    ] as const)("from %s to %s by %s is %j", (now, date, unit, text) => {
        expect(formatRelativeTime({ ...options, now, date, unit })).toBe(text);
    });

    it("reads the calendar in the time zone", () => {
        expect(
            formatRelativeTime({
                date: "2026-12-27T19:00Z",
                now: "2026-12-27T18:00Z",
                unit: "day",
                timeZone: "Asia/Kolkata",
                locale: "en",
            }),
        ).toBe("tomorrow");
    });

    it("keeps the rounded count when numbers are always written", () => {
        expect(
            formatRelativeTime({
                ...options,
                date: "2026-12-27T00:30Z",
                now: "2026-12-27T23:00Z",
                numeric: "always",
            }),
        ).toBe("1 day ago");
    });
});
