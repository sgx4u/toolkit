import { describe, expect, it } from "vitest";
import { readIncrement } from "./arithmetic.util.js";
import { readBusinessHours, readTimeRange } from "./business-config.util.js";
import { resolveBusinessCalendar } from "./business.util.js";
import { readDateList } from "./compare.util.js";
import { parseCronText } from "./cron.util.js";
import { isUsableStep, readDuration } from "./duration.util.js";
import { measureDuration } from "./duration-length.util.js";
import { readFiscalSettings } from "./fiscal.util.js";
import { readPattern } from "./format-pattern.util.js";
import { addGregorianMonths } from "./gregorian.util.js";
import { readConfiguredHolidays, readHolidayRules } from "./holiday.util.js";
import { readIntervalOrUndefined } from "./interval.util.js";
import { createOpeningHours } from "./opening-hours.util.js";
import { parseWithPattern } from "./parse-pattern.util.js";
import { occurrencesBetween, readRecurrenceRule } from "./recurrence.util.js";

describe("readIncrement", () => {
    it("returns a usable increment and undefined otherwise", () => {
        expect(readIncrement({ increment: 15, unit: "minute" })).toBe(15);
        expect(readIncrement({ increment: 7, unit: "minute" })).toBeUndefined();
        expect(readIncrement({ increment: 0, unit: "day" })).toBeUndefined();
    });
});

describe("business config", () => {
    it("reads windows", () => {
        expect(
            readTimeRange({ range: { start: "09:00", end: "17:00" } })?.start,
        ).toEqual({ hour: 9, minute: 0, second: 0, millisecond: 0 });
        expect(
            readTimeRange({ range: { start: "nope", end: "17:00" } }),
        ).toBeUndefined();
        expect(
            readBusinessHours({
                businessHours: [{ start: "09:00", end: "17:00" }],
            }),
        ).toHaveLength(1);
    });

    it("returns undefined for an unusable calendar", () => {
        expect(
            resolveBusinessCalendar({ timeZone: "Not/AZone" }),
        ).toBeUndefined();
        expect(
            resolveBusinessCalendar({
                workingDays: [],
                requireWorkingDay: true,
                timeZone: "UTC",
            }),
        ).toBeUndefined();
        expect(resolveBusinessCalendar({ timeZone: "UTC" })?.timeZone).toBe(
            "UTC",
        );
    });
});

describe("readDateList", () => {
    it("reads dates and rejects a bad list or zone", () => {
        expect(
            readDateList({
                values: ["2026-05-01T00:00:00Z"],
                timeZone: undefined,
            })?.[0]?.toISOString(),
        ).toBe("2026-05-01T00:00:00.000Z");
        expect(
            readDateList({ values: ["2026-02-30"], timeZone: "UTC" }),
        ).toBeUndefined();
        expect(
            readDateList({ values: [], timeZone: "Not/AZone" }),
        ).toBeUndefined();
    });
});

describe("cron", () => {
    it("parses a usable expression and returns undefined otherwise", () => {
        expect(parseCronText({ expression: "0 9 * * *" })?.hours).toEqual([9]);
        expect(parseCronText({ expression: "not cron" })).toBeUndefined();
    });
});

describe("duration", () => {
    it("reads a duration and a usable step", () => {
        expect(readDuration({ hours: 1 })).toEqual({ hours: 1 });
        expect(readDuration({ hours: 1, minutes: Number.NaN })).toBeUndefined();
        expect(isUsableStep({ hours: 1 })).toBe(true);
        expect(isUsableStep({ hours: 0 })).toBe(false);
        expect(
            measureDuration({
                duration: { hours: 1 },
                relativeTo: undefined,
                timeZone: "UTC",
            }),
        ).toBe(3_600_000);
        expect(
            measureDuration({
                duration: { months: 1 },
                relativeTo: undefined,
                timeZone: "UTC",
            }),
        ).toBeUndefined();
    });
});

describe("readFiscalSettings", () => {
    it("reads a start month and rejects one outside 1 through 12", () => {
        expect(readFiscalSettings({ fiscalYearStartMonth: 4 })).toEqual({
            startMonth: 4,
            label: "end-year",
        });
        expect(readFiscalSettings({ fiscalYearStartMonth: 0 })).toBeUndefined();
        expect(
            readFiscalSettings({ fiscalYearStartMonth: 13 }),
        ).toBeUndefined();
    });
});

describe("readPattern", () => {
    it("splits a usable pattern and rejects an unknown token", () => {
        expect(
            readPattern({ pattern: "yyyy-MM-dd", forParsing: true }),
        ).toEqual(expect.any(Array));
        expect(
            readPattern({ pattern: "yyyy-QQ", forParsing: true }),
        ).toBeUndefined();
    });
});

describe("addGregorianMonths", () => {
    it("constrains a missing day and rejects it when asked", () => {
        expect(
            addGregorianMonths({
                year: 2026,
                month: 1,
                day: 31,
                monthCount: 1,
                overflow: "constrain",
            }),
        ).toEqual({ year: 2026, month: 2, day: 28 });
        expect(
            addGregorianMonths({
                year: 2026,
                month: 1,
                day: 31,
                monthCount: 1,
                overflow: "reject",
            }),
        ).toBeUndefined();
    });
});

describe("holidays", () => {
    it("reads configured holidays and rules", () => {
        expect(
            readConfiguredHolidays({
                holidays: ["2026-05-01"],
                timeZone: "UTC",
            })?.[0]?.day,
        ).toEqual(expect.any(Number));
        expect(
            readConfiguredHolidays({
                holidays: ["2026-02-30"],
                timeZone: "UTC",
            }),
        ).toBeUndefined();
        expect(
            readHolidayRules({
                rules: [
                    {
                        name: "May Day",
                        date: { kind: "fixed", month: 5, day: 1 },
                    },
                ],
            }),
        ).toHaveLength(1);
        expect(
            readHolidayRules({
                rules: [
                    {
                        name: "Bad",
                        date: { kind: "fixed", month: 2, day: 30 },
                    },
                ],
            }),
        ).toBeUndefined();
    });
});

describe("readIntervalOrUndefined", () => {
    it("reads a valid interval", () => {
        const interval = readIntervalOrUndefined({
            value: {
                start: "2026-05-01T00:00:00Z",
                end: "2026-05-02T00:00:00Z",
            },
        });

        expect(interval?.start.toISOString()).toBe("2026-05-01T00:00:00.000Z");
        expect(
            readIntervalOrUndefined({
                value: {
                    start: "2026-05-02T00:00:00Z",
                    end: "2026-05-01T00:00:00Z",
                },
            }),
        ).toBeUndefined();
    });
});

describe("createOpeningHours", () => {
    it("reads a usable schedule and rejects a bad range", () => {
        expect(
            createOpeningHours({
                schedule: { hours: { 1: [{ start: "09:00", end: "17:00" }] } },
                timeZone: "UTC",
            }),
        ).toBeDefined();
        expect(
            createOpeningHours({
                schedule: { hours: { 1: [{ start: "nope", end: "17:00" }] } },
                timeZone: "UTC",
            }),
        ).toBeUndefined();
    });
});

describe("parseWithPattern", () => {
    it("parses matching text and returns undefined for a bad option", () => {
        expect(
            parseWithPattern({
                value: "2026-05-01",
                pattern: "yyyy-MM-dd",
                timeZone: "UTC",
                locale: "en-US",
                referenceDate: undefined,
                disambiguation: undefined,
            })?.toISOString(),
        ).toBe("2026-05-01T00:00:00.000Z");
        expect(
            parseWithPattern({
                value: "2026-05-01",
                pattern: "yyyy-MM-dd",
                timeZone: "Not/AZone",
                locale: "en-US",
                referenceDate: undefined,
                disambiguation: undefined,
            }),
        ).toBeUndefined();
    });
});

describe("recurrence", () => {
    it("reads a usable rule and returns undefined otherwise", () => {
        const rule = readRecurrenceRule({
            rule: {
                start: new Date("2026-05-01T00:00:00Z"),
                frequency: "daily",
            },
        });

        expect(rule?.frequency).toBe("daily");
        expect(
            readRecurrenceRule({
                rule: {
                    start: new Date("2026-05-01T00:00:00Z"),
                    frequency: "daily",
                    timeZone: "Not/AZone",
                },
            }),
        ).toBeUndefined();
        expect(
            occurrencesBetween({
                rule: rule!,
                start: Date.UTC(2026, 4, 1),
                end: Date.UTC(2026, 4, 4),
                limit: 10,
            }),
        ).toHaveLength(3);
        expect(
            occurrencesBetween({
                rule: rule!,
                start: Date.UTC(2026, 4, 1),
                end: Date.UTC(2026, 4, 10),
                limit: 1,
            }),
        ).toBeUndefined();
    });
});
