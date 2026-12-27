import { describe, expect, it } from "vitest";
import type { RecurrenceRuleType } from "../types/recurrence.type.js";
import { describeRecurrenceRule } from "./describe-recurrence-rule.js";

describe("describeRecurrenceRule", () => {
    it("names an every-other-week Monday and Friday schedule", () => {
        expect(
            describeRecurrenceRule({
                start: new Date("2026-11-26T09:00:00Z"),
                frequency: "weekly",
                interval: 2,
                byWeekday: [{ weekday: 1 }, { weekday: 5 }],
            }),
        ).toBe(
            "Every 2 weeks on Monday and Friday, starting 2026-11-26 09:00 in UTC",
        );
    });

    it("defaults the interval to 1 and still describes a leap-day yearly rule as every year", () => {
        expect(
            describeRecurrenceRule({
                start: new Date("2024-02-29T00:00:00Z"),
                frequency: "yearly",
            }),
        ).toBe("Every year, starting 2024-02-29 00:00 in UTC");
        expect(
            describeRecurrenceRule({
                start: new Date("2026-01-01T00:00:00Z"),
                frequency: "daily",
            }),
        ).toBe("Every day, starting 2026-01-01 00:00 in UTC");
        expect(
            describeRecurrenceRule({
                start: new Date("2025-12-31T00:00:00Z"),
                frequency: "monthly",
                interval: 3,
            }),
        ).toBe("Every 3 months, starting 2025-12-31 00:00 in UTC");
        expect(
            describeRecurrenceRule({
                start: new Date("2026-11-26T09:00:00Z"),
                frequency: "monthly",
                byWeekday: [
                    { weekday: 2, occurrence: 2 },
                    { weekday: 5, occurrence: -1 },
                ],
                byHour: [9, 17],
                count: 6,
            }),
        ).toBe(
            "Every month on the 2nd Tuesday and the last Friday at hours 9 and 17, 6 times, starting 2026-11-26 09:00 in UTC",
        );
    });
});

describe("describeRecurrenceRule writes every part", () => {
    const start = new Date("2026-11-26T09:00:00Z");

    it.each([
        {
            rule: { frequency: "hourly", interval: 6 },
            expected: "Every 6 hours",
        },
        { rule: { frequency: "minutely" }, expected: "Every minute" },
        { rule: { frequency: "secondly" }, expected: "Every second" },
        {
            rule: { frequency: "yearly", byMonth: [1, 6, 12] },
            expected: "Every year in January, June and December",
        },
        {
            rule: { frequency: "yearly", byWeekNumber: [1, -1] },
            expected:
                "Every year in the 1st and last weeks of the year on Thursday",
        },
        {
            rule: { frequency: "yearly", byYearDay: [100] },
            expected: "Every year on the 100th day of the year",
        },
        {
            rule: { frequency: "monthly", byMonthDay: [1, 15, -1, -2] },
            expected:
                "Every month on the 1st, 15th, last and second-to-last days of the month",
        },
        {
            rule: {
                frequency: "monthly",
                byWeekday: [
                    { weekday: 2, occurrence: 2 },
                    { weekday: 5, occurrence: -1 },
                    { weekday: 7 },
                ],
            },
            expected:
                "Every month on the 2nd Tuesday, the last Friday and Sunday",
        },
        {
            rule: {
                frequency: "daily",
                byHour: [9, 17],
                byMinute: [0, 30],
                bySecond: [15],
            },
            expected:
                "Every day at hours 9 and 17 at minutes 0 and 30 at second 15",
        },
        {
            rule: {
                frequency: "monthly",
                byWeekday: [{ weekday: 1 }, { weekday: 5 }],
                bySetPosition: [1, -1],
            },
            expected:
                "Every month on Monday and Friday, keeping the 1st and last of each period",
        },
        {
            rule: { frequency: "weekly", weekStart: 7, count: 10 },
            expected: "Every week, with weeks starting on Sunday, 10 times",
        },
        {
            rule: {
                frequency: "daily",
                until: new Date("2026-12-31T00:00:00Z"),
                additionalDates: [new Date("2026-12-25T09:00:00Z")],
                excludedDates: [
                    new Date("2026-12-01T09:00:00Z"),
                    new Date("2026-12-02T09:00:00Z"),
                ],
            },
            expected:
                "Every day, until 2026-12-31 00:00, plus 2026-12-25 09:00, except 2026-12-01 09:00 and 2026-12-02 09:00",
        },
    ])("writes $expected", ({ rule, expected }) => {
        expect(describeRecurrenceRule({ start, ...rule } as never)).toBe(
            `${expected}, starting 2026-11-26 09:00 in UTC`,
        );
    });

    it("leaves out a week start of Monday and an interval of one, which are the defaults", () => {
        expect(
            describeRecurrenceRule({
                start,
                frequency: "weekly",
                interval: 1,
                weekStart: 1,
            }),
        ).toBe("Every week, starting 2026-11-26 09:00 in UTC");
    });

    it("returns undefined for a rule that does not follow RFC 5545", () => {
        expect(
            describeRecurrenceRule({
                start,
                frequency: "daily",
                interval: 0,
            }),
        ).toBeUndefined();
    });

    it("never writes two rules that repeat differently the same way", () => {
        const rules: RecurrenceRuleType[] = [
            { start, frequency: "daily" },
            { start, frequency: "weekly" },
            { start, frequency: "monthly", interval: 3 },
            { start, frequency: "yearly", byMonth: [1, 6] },
            {
                start,
                frequency: "weekly",
                byWeekday: [{ weekday: 1 }, { weekday: 5 }],
            },
            { start, frequency: "daily", count: 1 },
        ];
        const seen = new Map<string, string>();
        for (const item of rules) {
            const text = describeRecurrenceRule(item);
            expect(text).toBeDefined();
            if (text === undefined) continue;
            const key = JSON.stringify({
                ...item,
                start: item.start.getTime(),
            });
            expect(seen.get(text) ?? key).toBe(key);
            seen.set(text, key);
        }
    });
});

describe("describeRecurrenceRule names the start and the zone", () => {
    it("tells apart rules that differ only in their start or zone", () => {
        const at = (text: string, timeZone?: string): string | undefined =>
            describeRecurrenceRule({
                start: new Date(text),
                frequency: "daily",
                ...(timeZone === undefined ? {} : { timeZone }),
            });
        expect(at("2026-01-05T09:00:00Z")).toBe(
            "Every day, starting 2026-01-05 09:00 in UTC",
        );
        expect(at("2026-01-05T10:00:00Z")).toBe(
            "Every day, starting 2026-01-05 10:00 in UTC",
        );
        expect(at("2026-01-05T14:00:00Z", "America/New_York")).toBe(
            "Every day, starting 2026-01-05 09:00 in America/New_York",
        );
        expect(at("2026-01-05T09:00:00.250Z")).toBe(
            "Every day, starting 2026-01-05 09:00:00.250 in UTC",
        );
    });

    it("writes until and the extra and excluded dates in the zone of the rule, and one count as once", () => {
        expect(
            describeRecurrenceRule({
                start: new Date("2026-01-05T14:00:00Z"),
                timeZone: "America/New_York",
                frequency: "daily",
                until: new Date("2026-02-05T14:00:00Z"),
                additionalDates: [new Date("2026-01-06T20:30:15Z")],
                excludedDates: [new Date("2026-01-07T14:00:00Z")],
            }),
        ).toBe(
            "Every day, until 2026-02-05 09:00, plus 2026-01-06 15:30:15, except 2026-01-07 09:00, starting 2026-01-05 09:00 in America/New_York",
        );
        expect(
            describeRecurrenceRule({
                start: new Date("2026-01-05T14:00:00Z"),
                frequency: "daily",
                count: 1,
            }),
        ).toBe("Every day, once, starting 2026-01-05 14:00 in UTC");
    });
});

describe("describeRecurrenceRule before year 0", () => {
    it("writes the year with its sign", () => {
        expect(
            describeRecurrenceRule({
                frequency: "yearly",
                start: new Date("-000044-03-15T00:00:00Z"),
                timeZone: "UTC",
            }),
        ).toBe("Every year, starting -0044-03-15 00:00 in UTC");
    });
});

describe("describeRecurrenceRule input is not mutated", () => {
    it("does not change a frozen rule or its Date", () => {
        const start = new Date("2026-11-26T09:00:00Z");
        const time = start.getTime();
        const rule = Object.freeze({
            start,
            frequency: "daily" as const,
        });
        expect(describeRecurrenceRule(rule)).toBe(
            "Every day, starting 2026-11-26 09:00 in UTC",
        );
        expect(start.getTime()).toBe(time);
    });
});
