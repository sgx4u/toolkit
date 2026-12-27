import { describe, expect, it, vi } from "vitest";
import type { RecurrenceRuleType } from "../types/recurrence.type.js";
import { getNextRecurrenceOccurrence } from "../get-next-recurrence-occurrence/get-next-recurrence-occurrence.js";
import { listRecurrenceOccurrences } from "../list-recurrence-occurrences/list-recurrence-occurrences.js";
import { getPreviousRecurrenceOccurrence } from "./get-previous-recurrence-occurrence.js";

const daily = {
    start: new Date("2026-11-26T09:00:00.000Z"),
    frequency: "daily" as const,
};

describe("getPreviousRecurrenceOccurrence", () => {
    it("returns the daily occurrence before now", () => {
        expect(
            getPreviousRecurrenceOccurrence({
                rule: daily,
                now: "2026-11-28T09:00:00Z",
            })?.toISOString(),
        ).toBe("2026-11-27T09:00:00.000Z");
        expect(
            getPreviousRecurrenceOccurrence({
                start: new Date("2099-01-01T00:00:00Z"),
                frequency: "daily",
            }),
        ).toBeUndefined();
        expect(
            getPreviousRecurrenceOccurrence({
                rule: daily,
                now: "2026-11-27T09:00:00Z",
                includeNow: true,
            })?.toISOString(),
        ).toBe("2026-11-27T09:00:00.000Z");
        expect(
            getPreviousRecurrenceOccurrence({
                rule: daily,
                now: "2026-11-26T09:00:00Z",
            }),
        ).toBeUndefined();
    });

    it("includes now only when asked and has nothing before the start", () => {
        expect(
            getPreviousRecurrenceOccurrence({
                rule: daily,
                now: "2026-11-28T09:00:00Z",
                includeNow: true,
            })?.toISOString(),
        ).toBe("2026-11-28T09:00:00.000Z");
        expect(
            getPreviousRecurrenceOccurrence({
                rule: { ...daily, count: 1 },
                now: "2026-11-28T09:00:00Z",
            })?.toISOString(),
        ).toBe("2026-11-26T09:00:00.000Z");
        expect(
            getPreviousRecurrenceOccurrence({
                rule: {
                    ...daily,
                    excludedDates: [new Date("2026-11-27T09:00:00.000Z")],
                },
                now: "2026-11-28T09:00:00Z",
            })?.toISOString(),
        ).toBe("2026-11-26T09:00:00.000Z");
    });

    it("returns undefined for a now that is not a real date", () => {
        expect(
            getPreviousRecurrenceOccurrence({ rule: daily, now: "nope" }),
        ).toBeUndefined();
        expect(
            getPreviousRecurrenceOccurrence({
                rule: daily,
                now: null as never,
            }),
        ).toBeUndefined();
        expect(
            getPreviousRecurrenceOccurrence({
                rule: daily,
                now: Number.NaN,
            }),
        ).toBeUndefined();
    });

    it("excludes now and evaluates a floating rule in UTC", () => {
        const now = "2026-11-28T09:00:00Z";
        expect(
            getPreviousRecurrenceOccurrence({
                rule: daily,
                now,
            })?.toISOString(),
        ).toBe(
            getPreviousRecurrenceOccurrence({
                rule: daily,
                now,
                includeNow: false,
            })?.toISOString(),
        );
        expect(
            getPreviousRecurrenceOccurrence({
                rule: { ...daily, timeZone: "UTC" },
                now,
            })?.toISOString(),
        ).toBe("2026-11-27T09:00:00.000Z");
    });

    it("keeps 09:00 wall time across the New York spring-forward", () => {
        expect(
            getPreviousRecurrenceOccurrence({
                rule: {
                    start: new Date("2024-03-09T14:00:00.000Z"),
                    frequency: "daily",
                    timeZone: "America/New_York",
                },
                now: "2024-03-11T13:00:00Z",
            })?.toISOString(),
        ).toBe("2024-03-10T13:00:00.000Z");
    });
});

describe("getPreviousRecurrenceOccurrence system clock", () => {
    it("uses the system clock when now is omitted", () => {
        vi.useFakeTimers();
        vi.setSystemTime(new Date("2026-11-27T10:00:00Z"));
        try {
            expect(
                getPreviousRecurrenceOccurrence({
                    rule: {
                        start: new Date("2026-11-26T09:00:00Z"),
                        frequency: "daily",
                    },
                })?.toISOString(),
            ).toBe("2026-11-27T09:00:00.000Z");
        } finally {
            vi.useRealTimers();
        }
    });
});

describe("getPreviousRecurrenceOccurrence far from the start and across long gaps", () => {
    const previous = (
        rule: RecurrenceRuleType,
        now: string,
        includeNow = false,
    ): string | undefined =>
        getPreviousRecurrenceOccurrence({
            rule,
            now,
            includeNow,
        })?.toISOString();

    it("finds the previous day of a rule that began over fifty years ago", () => {
        expect(
            previous(
                {
                    start: new Date("1950-01-01T09:00:00Z"),
                    frequency: "daily",
                },
                "2026-12-12T10:00:00Z",
            ),
        ).toBe("2026-12-12T09:00:00.000Z");
    });

    it("looks back as far as 29 February on a Monday needs", () => {
        const mondayLeapDay = {
            start: new Date("2016-02-29T09:00:00Z"),
            frequency: "yearly" as const,
            byMonth: [2],
            byMonthDay: [29],
            byWeekday: [{ weekday: 1 as const }],
        };
        expect(previous(mondayLeapDay, "2112-02-28T00:00:00Z")).toBe(
            "2072-02-29T09:00:00.000Z",
        );
        expect(previous(mondayLeapDay, "2112-02-29T09:00:00Z", true)).toBe(
            "2112-02-29T09:00:00.000Z",
        );
        expect(previous(mondayLeapDay, "2016-02-29T09:00:00Z")).toBeUndefined();
    });

    it("returns undefined for a rule that never matches", () => {
        expect(
            previous(
                {
                    start: new Date("2020-01-01T00:00:00Z"),
                    frequency: "daily",
                    byMonth: [2],
                    byMonthDay: [30],
                },
                "2026-06-01T00:00:00Z",
            ),
        ).toBeUndefined();
    });

    it("counts a COUNT rule from its start, in elapsed time for an hourly one", () => {
        expect(
            previous(
                {
                    start: new Date("1990-01-15T09:00:00Z"),
                    frequency: "monthly",
                    count: 400,
                },
                "2026-01-01T00:00:00Z",
            ),
        ).toBe("2023-04-15T09:00:00.000Z");
        expect(
            previous(
                {
                    start: new Date("2024-11-03T04:00:00Z"),
                    timeZone: "America/New_York",
                    frequency: "hourly",
                },
                "2024-11-03T07:00:00Z",
            ),
        ).toBe("2024-11-03T06:00:00.000Z");
    });

    it("looks at a RDATE before the rule's own occurrences", () => {
        expect(
            previous(
                {
                    start: new Date("2026-01-01T09:00:00Z"),
                    frequency: "yearly",
                    additionalDates: [new Date("2026-06-01T09:00:00Z")],
                },
                "2026-12-01T00:00:00Z",
            ),
        ).toBe("2026-06-01T09:00:00.000Z");
    });
});

describe("getPreviousRecurrenceOccurrence and getNextRecurrenceOccurrence agree with the listed occurrences", () => {
    it("finds the neighbours of an instant among the listed occurrences", () => {
        const rules: RecurrenceRuleType[] = [
            {
                start: new Date("2024-01-31T09:00:00Z"),
                frequency: "monthly",
                interval: 2,
            },
            {
                start: new Date("2024-01-01T09:00:00Z"),
                frequency: "weekly",
                byWeekday: [{ weekday: 1 }, { weekday: 4 }],
                interval: 3,
            },
            {
                start: new Date("2024-01-01T09:00:00Z"),
                timeZone: "America/New_York",
                frequency: "hourly",
                interval: 7,
                byMinute: [0, 20],
            },
            {
                start: new Date("2024-02-29T09:00:00Z"),
                frequency: "yearly",
                byWeekday: [{ weekday: 5, occurrence: -1 }],
                byMonth: [2, 11],
            },
        ];
        for (const rule of rules) {
            const listed = (
                listRecurrenceOccurrences({
                    rule,
                    start: new Date("2024-01-01T00:00:00Z"),
                    end: new Date("2030-01-01T00:00:00Z"),
                    limit: 100_000,
                }) ?? []
            ).map((date) => date.getTime());
            for (const now of [
                Date.parse("2024-06-15T12:34:56Z"),
                Date.parse("2025-03-09T07:00:00Z"),
                Date.parse("2026-11-01T06:00:00Z"),
                listed[3] as number,
            ]) {
                expect(
                    getNextRecurrenceOccurrence({ rule, now })?.getTime(),
                ).toBe(listed.find((instant) => instant > now));
                expect(
                    getPreviousRecurrenceOccurrence({ rule, now })?.getTime(),
                ).toBe(listed.filter((instant) => instant < now).at(-1));
                expect(
                    getNextRecurrenceOccurrence({
                        rule,
                        now,
                        includeNow: true,
                    })?.getTime(),
                ).toBe(listed.find((instant) => instant >= now));
                expect(
                    getPreviousRecurrenceOccurrence({
                        rule,
                        now,
                        includeNow: true,
                    })?.getTime(),
                ).toBe(listed.filter((instant) => instant <= now).at(-1));
            }
        }
    });

    it("finds an additional date more than 400 years before now", () => {
        const rule = {
            start: new Date("2024-01-01T00:00:00Z"),
            frequency: "yearly",
            byMonth: [2],
            byMonthDay: [30],
            excludedDates: [new Date("2026-05-05T00:00:00Z")],
            additionalDates: [
                new Date("2025-05-05T00:00:00Z"),
                new Date("2026-05-05T00:00:00Z"),
                new Date("2023-05-05T00:00:00Z"),
            ],
        } as const;
        expect(
            getPreviousRecurrenceOccurrence({
                rule,
                now: "3000-01-01T00:00:00Z",
            })?.toISOString(),
        ).toBe("2025-05-05T00:00:00.000Z");
        expect(
            getPreviousRecurrenceOccurrence({
                rule,
                now: "2025-05-05T00:00:00Z",
            }),
        ).toBeUndefined();
    });
});

describe("getPreviousRecurrenceOccurrence with hours out of order", () => {
    it("returns the latest hour", () => {
        expect(
            getPreviousRecurrenceOccurrence({
                rule: {
                    start: new Date("2026-01-01T09:00:00Z"),
                    frequency: "daily",
                    byHour: [17, 9],
                    bySetPosition: [2, 1],
                    timeZone: "UTC",
                },
                now: "2026-01-05T20:00:00Z",
            })?.toISOString(),
        ).toBe("2026-01-05T17:00:00.000Z");
    });
});

describe("getPreviousRecurrenceOccurrence set position steps", () => {
    it("returns undefined when the steps of every window pass one limit", () => {
        expect(
            getPreviousRecurrenceOccurrence({
                rule: {
                    start: new Date("2026-01-01T00:00:00Z"),
                    frequency: "yearly",
                    byMonth: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
                    byHour: Array.from({ length: 24 }, (_, hour) => hour),
                    byMinute: Array.from({ length: 60 }, (_, minute) => minute),
                    bySecond: Array.from({ length: 60 }, (_, second) => second),
                    bySetPosition: [1],
                },
                now: "2026-07-20T20:00:00Z",
            }),
        ).toBeUndefined();
    });
});
