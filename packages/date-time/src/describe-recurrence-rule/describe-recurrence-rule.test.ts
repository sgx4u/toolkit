import fc from "fast-check";
import { describe, expect, it } from "vitest";
import type { RecurrenceRuleType } from "../recurrence.js";
import { describeRecurrenceRule } from "../recurrence.js";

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
    });

    it("throws when the rule is missing", () => {
        expect(() => describeRecurrenceRule(null as never)).toThrow(TypeError);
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

    it("returns undefined for a rule that does not follow RFC 5545 and throws for a rule of the wrong shape", () => {
        expect(
            describeRecurrenceRule({
                start,
                frequency: "daily",
                interval: 0,
            }),
        ).toBeUndefined();
        expect(() => describeRecurrenceRule(null as never)).toThrow(
            'describeRecurrenceRule: expected "rule" to be a recurrence rule, but received null.',
        );
    });

    // The brute-force comparison is slow on a loaded CI runner.
    it("never writes two rules that repeat differently the same way", () => {
        const list = (
            low: number,
            high: number,
            maximum = 3,
        ): fc.Arbitrary<number[] | undefined> =>
            fc.option(
                fc.uniqueArray(fc.integer({ min: low, max: high }), {
                    minLength: 1,
                    maxLength: maximum,
                }),
                { nil: undefined },
            );
        const weekday = fc.record(
            {
                weekday: fc.integer({ min: 1, max: 7 }) as fc.Arbitrary<
                    1 | 2 | 3 | 4 | 5 | 6 | 7
                >,
                occurrence: fc.constantFrom(1, 2, -1, -2, 5, 53),
            },
            { requiredKeys: ["weekday"] },
        );
        const date = fc
            .integer({ min: 0, max: 400 })
            .map((day) => new Date(Date.UTC(2026, 0, 1 + day, 9)));
        const rule = fc
            .record(
                {
                    frequency: fc.constantFrom(
                        "yearly" as const,
                        "monthly" as const,
                    ),
                    interval: fc.integer({ min: 1, max: 4 }),
                    count: fc.integer({ min: 1, max: 5 }),
                    until: date,
                    weekStart: fc.integer({ min: 1, max: 7 }) as fc.Arbitrary<
                        1 | 2 | 3 | 4 | 5 | 6 | 7
                    >,
                    byMonth: list(1, 12),
                    byMonthDay: list(-31, 31),
                    byWeekday: fc.option(
                        fc.uniqueArray(weekday, {
                            minLength: 1,
                            maxLength: 3,
                            selector: (item) =>
                                `${item.weekday}/${item.occurrence}`,
                        }),
                        { nil: undefined },
                    ),
                    byHour: list(0, 23),
                    byMinute: list(0, 59),
                    bySecond: list(0, 59),
                    bySetPosition: list(-3, 3),
                    additionalDates: fc.array(date, { maxLength: 2 }),
                    excludedDates: fc.array(date, { maxLength: 2 }),
                },
                { requiredKeys: ["frequency"] },
            )
            .map((sample): RecurrenceRuleType => {
                const { until, count, ...rest } = sample;
                const clean = Object.fromEntries(
                    Object.entries(rest).filter(
                        ([, value]) => value !== undefined,
                    ),
                );
                return {
                    start,
                    ...(clean as { frequency: "yearly" }),
                    ...(count !== undefined && until === undefined
                        ? { count }
                        : {}),
                    ...(until !== undefined && count === undefined
                        ? { until }
                        : {}),
                };
            });
        const canonical = (value: RecurrenceRuleType): string =>
            JSON.stringify({
                ...value,
                interval: value.interval ?? 1,
                weekStart: value.weekStart ?? 1,
                additionalDates: (value.additionalDates ?? []).map((item) =>
                    item.getTime(),
                ),
                excludedDates: (value.excludedDates ?? []).map((item) =>
                    item.getTime(),
                ),
            });
        fc.assert(
            fc.property(
                fc.array(rule, { minLength: 2, maxLength: 80 }),
                (rules) => {
                    const seen = new Map<string, string>();
                    for (const item of rules) {
                        const text = describeRecurrenceRule(item);
                        if (text === undefined) continue;

                        const key = canonical(item);
                        if ((seen.get(text) ?? key) !== key) return false;

                        seen.set(text, key);
                    }

                    return true;
                },
            ),
            { numRuns: 300, seed: 20_261_212 },
        );
    }, 30_000);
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
