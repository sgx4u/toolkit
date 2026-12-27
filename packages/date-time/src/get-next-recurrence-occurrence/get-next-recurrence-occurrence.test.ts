import { describe, expect, it, vi } from "vitest";
import type { RecurrenceRuleType } from "../types/recurrence.type.js";
import { getNextRecurrenceOccurrence } from "./get-next-recurrence-occurrence.js";

const daily = {
    start: new Date("2026-11-26T09:00:00.000Z"),
    frequency: "daily" as const,
};

describe("getNextRecurrenceOccurrence", () => {
    it("returns the following daily occurrence", () => {
        expect(
            getNextRecurrenceOccurrence({
                rule: daily,
                now: "2026-11-26T09:00:00Z",
            })?.toISOString(),
        ).toBe("2026-11-27T09:00:00.000Z");
        expect(
            getNextRecurrenceOccurrence({
                start: new Date("2020-01-01T00:00:00Z"),
                frequency: "daily",
                count: 1,
            }),
        ).toBeUndefined();
    });

    it("includes now only when asked and stops at count or until", () => {
        expect(
            getNextRecurrenceOccurrence({
                rule: daily,
                now: "2026-11-26T09:00:00Z",
                includeNow: true,
            })?.toISOString(),
        ).toBe("2026-11-26T09:00:00.000Z");
        expect(
            getNextRecurrenceOccurrence({
                rule: daily,
                now: "2026-11-25T09:00:00Z",
            })?.toISOString(),
        ).toBe("2026-11-26T09:00:00.000Z");
        expect(
            getNextRecurrenceOccurrence({
                rule: { ...daily, count: 1 },
                now: "2026-11-26T09:00:00Z",
            }),
        ).toBeUndefined();
        expect(
            getNextRecurrenceOccurrence({
                rule: { ...daily, until: new Date("2026-11-26T09:00:00.000Z") },
                now: "2026-11-26T09:00:00Z",
            }),
        ).toBeUndefined();
        expect(
            getNextRecurrenceOccurrence({
                rule: {
                    ...daily,
                    excludedDates: [new Date("2026-11-27T09:00:00.000Z")],
                },
                now: "2026-11-26T09:00:00Z",
            })?.toISOString(),
        ).toBe("2026-11-28T09:00:00.000Z");
        expect(
            getNextRecurrenceOccurrence({
                rule: { ...daily, count: 1 },
                now: "2026-11-27T09:00:00Z",
            }),
        ).toBeUndefined();
    });

    it("returns undefined for a now that is not a real date", () => {
        expect(
            getNextRecurrenceOccurrence({ rule: daily, now: "nope" }),
        ).toBeUndefined();
        expect(
            getNextRecurrenceOccurrence({ rule: daily, now: null as never }),
        ).toBeUndefined();
        expect(
            getNextRecurrenceOccurrence({ rule: daily, now: Number.NaN }),
        ).toBeUndefined();
    });

    it("excludes now and evaluates a floating rule in UTC", () => {
        const now = "2026-11-26T09:00:00Z";
        expect(
            getNextRecurrenceOccurrence({ rule: daily, now })?.toISOString(),
        ).toBe(
            getNextRecurrenceOccurrence({
                rule: daily,
                now,
                includeNow: false,
            })?.toISOString(),
        );
        expect(
            getNextRecurrenceOccurrence({
                rule: { ...daily, timeZone: "UTC" },
                now,
            })?.toISOString(),
        ).toBe("2026-11-27T09:00:00.000Z");
    });

    it("keeps 09:00 wall time across the New York spring-forward", () => {
        expect(
            getNextRecurrenceOccurrence({
                rule: {
                    start: new Date("2024-03-09T14:00:00.000Z"),
                    frequency: "daily",
                    timeZone: "America/New_York",
                },
                now: "2024-03-09T14:00:00Z",
            })?.toISOString(),
        ).toBe("2024-03-10T13:00:00.000Z");
    });
});

describe("getNextRecurrenceOccurrence system clock", () => {
    it("uses the system clock when now is omitted", () => {
        vi.useFakeTimers();
        vi.setSystemTime(new Date("2026-11-27T10:00:00Z"));
        try {
            expect(
                getNextRecurrenceOccurrence({
                    rule: {
                        start: new Date("2026-11-26T09:00:00Z"),
                        frequency: "daily",
                    },
                })?.toISOString(),
            ).toBe("2026-11-28T09:00:00.000Z");
        } finally {
            vi.useRealTimers();
        }
    });
});

describe("getNextRecurrenceOccurrence far from the start and across long gaps", () => {
    const next = (rule: RecurrenceRuleType, now: string): string | undefined =>
        getNextRecurrenceOccurrence({ rule, now })?.toISOString();

    it("finds the next day of a rule that began over fifty years ago", () => {
        expect(
            next(
                {
                    start: new Date("1950-01-01T09:00:00Z"),
                    frequency: "daily",
                },
                "2026-12-12T10:00:00Z",
            ),
        ).toBe("2026-12-13T09:00:00.000Z");
        expect(
            next(
                {
                    start: new Date("1950-01-01T09:00:00Z"),
                    frequency: "hourly",
                    interval: 5,
                },
                "2026-12-12T10:00:00Z",
            ),
        ).toBe("2026-12-12T13:00:00.000Z");
    });

    it("waits as long as 29 February on a Monday needs", () => {
        const mondayLeapDay = {
            start: new Date("2016-02-29T09:00:00Z"),
            frequency: "yearly" as const,
            byMonth: [2],
            byMonthDay: [29],
            byWeekday: [{ weekday: 1 as const }],
        };
        expect(next(mondayLeapDay, "2016-03-01T00:00:00Z")).toBe(
            "2044-02-29T09:00:00.000Z",
        );
        expect(next(mondayLeapDay, "2072-03-01T00:00:00Z")).toBe(
            "2112-02-29T09:00:00.000Z",
        );
    });

    it("returns undefined for a rule that never matches, and does so quickly", () => {
        for (const frequency of ["daily", "hourly"] as const) {
            expect(
                next(
                    {
                        start: new Date("2026-01-01T00:00:00Z"),
                        frequency,
                        byMonth: [2],
                        byMonthDay: [30],
                    },
                    "2026-06-01T00:00:00Z",
                ),
            ).toBeUndefined();
        }
    });

    it("counts a COUNT rule from its start and keeps an RDATE after it", () => {
        const rule = {
            start: new Date("1990-01-15T09:00:00Z"),
            frequency: "monthly" as const,
            count: 400,
        };
        expect(next(rule, "2023-03-15T09:00:00Z")).toBe(
            "2023-04-15T09:00:00.000Z",
        );
        expect(next(rule, "2023-04-15T09:00:00Z")).toBeUndefined();
        expect(
            next(
                {
                    ...rule,
                    additionalDates: [new Date("2030-01-01T00:00:00Z")],
                },
                "2023-04-15T09:00:00Z",
            ),
        ).toBe("2030-01-01T00:00:00.000Z");
    });

    it("steps hourly through the repeated hour in New York", () => {
        const rule = {
            start: new Date("2024-11-03T04:00:00Z"),
            timeZone: "America/New_York",
            frequency: "hourly" as const,
        };
        expect(next(rule, "2024-11-03T05:30:00Z")).toBe(
            "2024-11-03T06:00:00.000Z",
        );
    });

    it.each([
        ["a rule that ended", { frequency: "daily" as const, count: 2 }],
        [
            "a rule that never matches",
            {
                frequency: "yearly" as const,
                byMonth: [2],
                byMonthDay: [30],
            },
        ],
    ] as const)(
        "finds an additional date more than 400 years after %s",
        (_, parts) => {
            const rule = {
                ...parts,
                start: new Date("2024-01-01T00:00:00Z"),
                excludedDates: [new Date("3400-05-05T00:00:00Z")],
                additionalDates: [
                    new Date("3600-05-05T00:00:00Z"),
                    new Date("3500-05-05T00:00:00Z"),
                    new Date("3400-05-05T00:00:00Z"),
                ],
            };
            expect(
                getNextRecurrenceOccurrence({
                    rule,
                    now: "2026-01-01T00:00:00Z",
                })?.toISOString(),
            ).toBe("3500-05-05T00:00:00.000Z");
        },
    );

    it("does not change a frozen rule or its Date", () => {
        const start = new Date("2026-11-26T09:00:00.000Z");
        const time = start.getTime();
        const rule = Object.freeze({ start, frequency: "daily" as const });
        expect(
            getNextRecurrenceOccurrence({
                rule,
                now: "2026-11-26T09:00:00Z",
            })?.toISOString(),
        ).toBe("2026-11-27T09:00:00.000Z");
        expect(start.getTime()).toBe(time);
    });

    it("forgets old zone offsets when it holds too many, so rules cannot grow it without bound", () => {
        const formatToParts = vi.spyOn(
            Intl.DateTimeFormat.prototype,
            "formatToParts",
        );
        const countReads = (year: number): number => {
            formatToParts.mockClear();
            getNextRecurrenceOccurrence({
                rule: {
                    start: new Date(Date.UTC(year, 0, 1)),
                    frequency: "hourly",
                    timeZone: "America/New_York",
                    byHour: [5],
                },
                now: "2026-01-01T00:00:00Z",
            });

            return formatToParts.mock.calls.length;
        };
        try {
            const first = countReads(2200);
            expect(countReads(2200)).toBeLessThan(first / 2);

            for (let year = 2201; year <= 2700; year += 1) countReads(year);

            expect(countReads(2200)).toBeGreaterThan(first / 2);
        } finally {
            formatToParts.mockRestore();
        }
    });
});
