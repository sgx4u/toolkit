import { describe, expect, it, vi } from "vitest";
import { listRecurrenceOccurrences } from "../list-recurrence-occurrences/list-recurrence-occurrences.js";
import { parseNaturalRecurrence } from "./parse-natural-recurrence.js";

// A Thursday.
const options = { start: "2026-11-26T12:00:00Z", timeZone: "UTC" };

function read(text: string) {
    return parseNaturalRecurrence({ text, ...options });
}

function occurrences(text: string, count = 3): string[] | undefined {
    const rule = read(text);

    return (
        rule &&
        listRecurrenceOccurrences({
            rule,
            start: options.start,
            end: "2028-01-01T00:00:00Z",
            limit: 10_000,
        })
            ?.slice(0, count)
            .map((date) => date.toISOString().slice(0, 16))
    );
}

describe("parseNaturalRecurrence", () => {
    it.each([
        [
            "every weekday at 9am",
            ["2026-11-27T09:00", "2026-11-30T09:00", "2026-12-01T09:00"],
        ],
        [
            "Every 2 weeks on Monday and Thursday",
            ["2026-11-26T12:00", "2026-12-07T12:00", "2026-12-10T12:00"],
        ],
        [
            "monthly on the 15th",
            ["2026-12-15T12:00", "2027-01-15T12:00", "2027-02-15T12:00"],
        ],
        [
            "every last friday of the month",
            ["2026-11-27T12:00", "2026-12-25T12:00", "2027-01-29T12:00"],
        ],
        [
            "monthly on the last day at 17:30",
            ["2026-11-30T17:30", "2026-12-31T17:30", "2027-01-31T17:30"],
        ],
        [
            "every other day at noon",
            ["2026-11-26T12:00", "2026-11-28T12:00", "2026-11-30T12:00"],
        ],
        [
            "each weekend",
            ["2026-11-28T12:00", "2026-11-29T12:00", "2026-12-05T12:00"],
        ],
        [
            "every mondays, wednesdays & fridays at 8 a.m.",
            ["2026-11-27T08:00", "2026-11-30T08:00", "2026-12-02T08:00"],
        ],
        [
            "every month on the 1st and the 15th",
            ["2026-12-01T12:00", "2026-12-15T12:00", "2027-01-01T12:00"],
        ],
        [
            "monthly on the second tuesday",
            ["2026-12-08T12:00", "2027-01-12T12:00", "2027-02-09T12:00"],
        ],
        ["yearly", ["2026-11-26T12:00", "2027-11-26T12:00"]],
        [
            "every 3 months",
            ["2026-11-26T12:00", "2027-02-26T12:00", "2027-05-26T12:00"],
        ],
    ])("reads %s", (text, expected) => {
        expect(occurrences(text)).toEqual(expected);
    });

    it("includes the day after until", () => {
        const rule = read("daily until 31 Dec 2026");
        expect(rule?.until?.toISOString()).toBe("2026-12-31T23:59:59.999Z");
        expect(occurrences("daily until 28 nov", 9)).toEqual([
            "2026-11-26T12:00",
            "2026-11-27T12:00",
            "2026-11-28T12:00",
        ]);
        expect(occurrences("daily at 9pm until tomorrow", 9)).toEqual([
            "2026-11-26T21:00",
            "2026-11-27T21:00",
        ]);
    });

    it.each([
        ["in 3 days", "2026-11-29"],
        ["3 days from now,", "2026-11-29"],
        ["in a week", "2026-12-03"],
        ["in 2 months", "2027-01-26"],
        ["in 1 year", "2027-11-26"],
    ])("includes the day of until %s whatever the clock", (words, day) => {
        for (const start of ["2026-11-26", "2026-11-26T12:00:00Z"]) {
            for (const text of ["daily", "daily at 9am"]) {
                const rule = parseNaturalRecurrence({
                    text: `${text} until ${words}`,
                    start,
                    timeZone: "UTC",
                });
                expect(rule?.until?.toISOString()).toBe(`${day}T23:59:59.999Z`);
            }
        }
    });

    it("reads a length after until with a clock and no start", () => {
        vi.useFakeTimers();
        vi.setSystemTime(new Date("2026-11-26T12:34:56.789Z"));
        try {
            expect(
                parseNaturalRecurrence({
                    text: "daily at 9am until in 3 days",
                    timeZone: "UTC",
                })?.until?.toISOString(),
            ).toBe("2026-11-29T23:59:59.999Z");
        } finally {
            vi.useRealTimers();
        }
    });

    it.each(["in 24 hours", "in 1440 minutes", "now", "in 3 days at 5pm"])(
        "returns undefined for until %s from any start",
        (words) => {
            for (const start of ["2026-11-26", "2026-11-26T12:00:00Z"]) {
                expect(
                    parseNaturalRecurrence({
                        text: `daily until ${words}`,
                        start,
                        timeZone: "UTC",
                    }),
                ).toBeUndefined();
            }
        },
    );

    it("reads the before the last day of a list", () => {
        expect(
            read("monthly on the 15th and the last day")?.byMonthDay,
        ).toEqual([15, -1]);
    });

    it("reads commas before a clock, a day, and a year", () => {
        const rule = read("every day, at 9am, until Dec 31, 2026");
        expect(rule?.start.toISOString()).toBe("2026-11-27T09:00:00.000Z");
        expect(rule?.until?.toISOString()).toBe("2026-12-31T23:59:59.999Z");
        expect(read("every monday, friday, and sunday")?.byWeekday).toEqual([
            { weekday: 1 },
            { weekday: 5 },
            { weekday: 7 },
        ]);
    });

    it("gives only the parts the phrase names", () => {
        expect(read("weekly on friday")).toEqual({
            start: new Date("2026-11-27T12:00:00Z"),
            timeZone: "UTC",
            frequency: "weekly",
            byWeekday: [{ weekday: 5 }],
        });
    });

    it("keeps the wall time of the zone", () => {
        const rule = parseNaturalRecurrence({
            text: "every day at 9am",
            start: "2026-03-07T00:00:00Z",
            timeZone: "America/New_York",
        });
        expect(
            listRecurrenceOccurrences({
                rule: rule!,
                start: "2026-03-07T00:00:00Z",
                end: "2026-03-09T00:00:00Z",
            })?.map((date) => date.toISOString()),
        ).toEqual(["2026-03-07T14:00:00.000Z", "2026-03-08T13:00:00.000Z"]);
    });

    it("starts from the system clock", () => {
        vi.useFakeTimers();
        vi.setSystemTime(new Date("2026-11-26T12:34:56.789Z"));
        try {
            expect(
                parseNaturalRecurrence({
                    text: "daily",
                    timeZone: "UTC",
                })?.start.toISOString(),
            ).toBe("2026-11-26T00:00:00.000Z");
            expect(
                parseNaturalRecurrence({
                    text: "daily at 9",
                    timeZone: "UTC",
                })?.start.toISOString(),
            ).toBe("2026-11-27T09:00:00.000Z");
        } finally {
            vi.useRealTimers();
        }
    });

    it.each([
        "",
        "tomorrow",
        "every",
        "every 0 days",
        "every second monday",
        "every funday",
        "every monday and",
        "every day at 25",
        "every day at 9am and 5pm",
        "daily on monday",
        "monthly on the 32nd",
        "monthly on 15",
        "every 1.5 weeks",
        "daily until never",
        "second monday",
        "the last friday",
        "daily until tomorrow at 5pm",
        "daily until 2026-01-01",
        "daily until 31 Dec 2026 until 1 Jan 2027",
        `every ${"monday and ".repeat(50)}friday`,
    ])("returns undefined for %j", (text) => {
        expect(read(text)).toBeUndefined();
    });

    it("returns undefined for an unusable zone or start", () => {
        expect(
            parseNaturalRecurrence({ text: "daily", timeZone: "Mars/Base" }),
        ).toBeUndefined();
        expect(
            parseNaturalRecurrence({ ...options, text: "daily", start: "no" }),
        ).toBeUndefined();
        expect(parseNaturalRecurrence("whenever")).toBeUndefined();
    });

    it.each([
        "last friday of every month",
        "the last friday of the month",
        "each last friday of each month",
    ])("reads %j", (text) => {
        expect(read(text)?.byWeekday).toEqual([{ weekday: 5, occurrence: -1 }]);
    });

    it.each([
        ["next week", "2026-11-30T23:59:59.999Z"],
        ["next month", "2026-12-01T23:59:59.999Z"],
    ])("reads until %s as its first day", (words, until) => {
        const rule = parseNaturalRecurrence({
            text: `daily until ${words}`,
            start: "2026-11-26T00:00:00Z",
            timeZone: "UTC",
        });
        expect(rule?.until?.toISOString()).toBe(until);
    });

    it.each(["every day", "every day at midnight"])(
        "keeps midnight for %j on a day that skips it",
        (text) => {
            const rule = parseNaturalRecurrence({
                text,
                start: "2026-03-08",
                timeZone: "America/Havana",
            });
            expect(rule?.start.toISOString()).toBe("2026-03-09T04:00:00.000Z");
        },
    );

    it("never starts before a start with a fraction of a second", () => {
        const rule = parseNaturalRecurrence({
            text: "every day at 9am",
            start: "2026-11-26T09:00:00.500Z",
            timeZone: "UTC",
        });

        expect(rule?.start.toISOString()).toBe("2026-11-27T09:00:00.000Z");
    });
});
