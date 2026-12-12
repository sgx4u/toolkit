import fc from "fast-check";
import { describe, expect, it } from "vitest";
import type { RecurrenceRuleType } from "../recurrence.js";
import { readDateParts } from "../utils/time-zone.util.js";
import {
    describeRecurrenceRule,
    formatRecurrenceRule,
    getNextRecurrenceOccurrence,
    getPreviousRecurrenceOccurrence,
    listRecurrenceOccurrences,
} from "../recurrence.js";

function iso(dates: readonly Date[] | undefined): string[] {
    return (dates ?? []).map((date) => date.toISOString());
}

const january = {
    start: new Date("2024-01-01T00:00:00Z"),
    end: new Date("2024-06-01T00:00:00Z"),
};

describe("listRecurrenceOccurrences", () => {
    it("includes the start and excludes an occurrence on the end", () => {
        const rule = {
            start: new Date("2026-11-26T09:00:00Z"),
            frequency: "daily" as const,
            count: 2,
        };

        expect(
            iso(
                listRecurrenceOccurrences({
                    rule: rule,
                    start: new Date("2026-11-26T00:00:00Z"),
                    end: new Date("2026-11-30T00:00:00Z"),
                }),
            ),
        ).toEqual(["2026-11-26T09:00:00.000Z", "2026-11-27T09:00:00.000Z"]);
        expect(
            listRecurrenceOccurrences({
                rule: rule,
                start: new Date("2026-11-26T09:00:00Z"),
                end: new Date("2026-11-26T09:00:00Z"),
            }),
        ).toEqual([]);
        expect(
            iso(
                listRecurrenceOccurrences({
                    rule: rule,
                    start: new Date("2026-11-27T09:00:00Z"),
                    end: new Date("2026-11-27T09:00:00.001Z"),
                }),
            ),
        ).toEqual(["2026-11-27T09:00:00.000Z"]);
        expect(
            listRecurrenceOccurrences({
                rule: rule,
                start: new Date("2026-11-26T09:00:00Z"),
                end: new Date("2026-11-26T09:00:00Z"),
                limit: 5,
            }),
        ).toEqual([]);
    });

    it("lands on the last day of a short month and skips a year without leap day", () => {
        expect(
            iso(
                listRecurrenceOccurrences({
                    rule: {
                        start: new Date("2024-01-31T00:00:00Z"),
                        frequency: "monthly",
                        byMonthDay: [-1],
                        count: 3,
                    },
                    start: new Date("2024-01-01T00:00:00Z"),
                    end: new Date("2024-04-01T00:00:00Z"),
                }),
            ),
        ).toEqual([
            "2024-01-31T00:00:00.000Z",
            "2024-02-29T00:00:00.000Z",
            "2024-03-31T00:00:00.000Z",
        ]);
        expect(
            iso(
                listRecurrenceOccurrences({
                    rule: {
                        start: new Date("2023-01-31T00:00:00Z"),
                        frequency: "monthly",
                        byMonthDay: [-1],
                        count: 3,
                    },
                    start: new Date("2023-01-01T00:00:00Z"),
                    end: new Date("2023-04-01T00:00:00Z"),
                }),
            ),
        ).toEqual([
            "2023-01-31T00:00:00.000Z",
            "2023-02-28T00:00:00.000Z",
            "2023-03-31T00:00:00.000Z",
        ]);
        expect(
            iso(
                listRecurrenceOccurrences({
                    rule: {
                        start: new Date("2024-01-30T00:00:00Z"),
                        frequency: "monthly",
                        byMonthDay: [30],
                        count: 4,
                    },
                    start: january.start,
                    end: january.end,
                }),
            ),
        ).toEqual([
            "2024-01-30T00:00:00.000Z",
            "2024-03-30T00:00:00.000Z",
            "2024-04-30T00:00:00.000Z",
            "2024-05-30T00:00:00.000Z",
        ]);
        expect(
            iso(
                listRecurrenceOccurrences({
                    rule: {
                        start: new Date("2024-02-29T00:00:00Z"),
                        frequency: "yearly",
                        count: 5,
                    },
                    start: new Date("2024-01-01T00:00:00Z"),
                    end: new Date("2029-01-01T00:00:00Z"),
                }),
            ),
        ).toEqual(["2024-02-29T00:00:00.000Z", "2028-02-29T00:00:00.000Z"]);
    });

    it("keeps 09:00 local time across the New York spring-forward", () => {
        expect(
            iso(
                listRecurrenceOccurrences({
                    rule: {
                        start: new Date("2024-03-09T14:00:00Z"),
                        timeZone: "America/New_York",
                        frequency: "daily",
                        count: 3,
                    },
                    start: new Date("2024-03-09T00:00:00Z"),
                    end: new Date("2024-03-12T00:00:00Z"),
                }),
            ),
        ).toEqual([
            "2024-03-09T14:00:00.000Z",
            "2024-03-10T13:00:00.000Z",
            "2024-03-11T13:00:00.000Z",
        ]);
    });

    it("drops an excluded date and defaults limit to 1000", () => {
        const rule = {
            start: new Date("2026-11-26T09:00:00Z"),
            frequency: "daily" as const,
            count: 3,
            excludedDates: [new Date("2026-11-27T09:00:00Z")],
        };

        expect(
            iso(
                listRecurrenceOccurrences({
                    rule: rule,
                    start: new Date("2026-11-26T00:00:00Z"),
                    end: new Date("2026-11-30T00:00:00Z"),
                }),
            ),
        ).toEqual(["2026-11-26T09:00:00.000Z", "2026-11-28T09:00:00.000Z"]);
    });

    it("throws when the limit or zone is invalid and returns undefined for bad data", () => {
        const rule = {
            start: new Date("2026-11-26T09:00:00Z"),
            frequency: "daily" as const,
        };
        const between = {
            start: new Date("2026-11-26T00:00:00Z"),
            end: new Date("2026-12-06T00:00:00Z"),
        };

        expect(() =>
            listRecurrenceOccurrences({
                rule,
                start: between.start,
                end: between.end,
                limit: 3,
            }),
        ).toThrow(RangeError);
        expect(() =>
            listRecurrenceOccurrences({
                rule,
                start: between.start,
                end: between.end,
                limit: 0,
            }),
        ).toThrow(RangeError);
        expect(() =>
            listRecurrenceOccurrences({
                rule,
                start: between.start,
                end: between.end,
                limit: 1.5,
            }),
        ).toThrow(RangeError);
        expect(
            listRecurrenceOccurrences({
                rule: rule,
                start: new Date("2026-12-01T00:00:00Z"),
                end: new Date("2026-11-01T00:00:00Z"),
            }),
        ).toBeUndefined();
        expect(() =>
            listRecurrenceOccurrences({
                rule: { ...rule, timeZone: "Mars/Base" },
                start: between.start,
                end: between.end,
            }),
        ).toThrow(RangeError);
    });
});

describe("listRecurrenceOccurrences period expansion", () => {
    const wholeYear = {
        start: new Date("2026-01-01T00:00:00Z"),
        end: new Date("2030-12-31T00:00:00Z"),
    };

    it("drops instants after until even inside a period", () => {
        expect(
            iso(
                listRecurrenceOccurrences({
                    rule: {
                        start: new Date("2026-11-23T09:00:00Z"),
                        frequency: "weekly",
                        byWeekday: [{ weekday: 1 }, { weekday: 5 }],
                        until: new Date("2026-11-25T00:00:00Z"),
                    },
                    ...wholeYear,
                }),
            ),
        ).toEqual(["2026-11-23T09:00:00.000Z"]);
    });

    it("keeps only days in the requested months", () => {
        expect(
            iso(
                listRecurrenceOccurrences({
                    rule: {
                        start: new Date("2026-05-30T09:00:00Z"),
                        frequency: "daily",
                        byMonth: [6],
                        count: 2,
                    },
                    ...wholeYear,
                }),
            ),
        ).toEqual(["2026-06-01T09:00:00.000Z", "2026-06-02T09:00:00.000Z"]);
    });

    it("keeps only the requested days of the year", () => {
        expect(
            iso(
                listRecurrenceOccurrences({
                    rule: {
                        start: new Date("2026-01-01T09:00:00Z"),
                        frequency: "yearly",
                        byYearDay: [100, 200],
                        count: 2,
                    },
                    ...wholeYear,
                }),
            ),
        ).toEqual(["2026-04-10T09:00:00.000Z", "2026-07-19T09:00:00.000Z"]);
    });

    it("skips a wall time that a daylight-saving gap removes", () => {
        expect(
            iso(
                listRecurrenceOccurrences({
                    rule: {
                        start: new Date("2024-03-09T07:30:00Z"),
                        timeZone: "America/New_York",
                        frequency: "daily",
                        byHour: [2],
                        byMinute: [30],
                        count: 3,
                    },
                    start: new Date("2024-03-01T00:00:00Z"),
                    end: new Date("2024-04-30T00:00:00Z"),
                }),
            ),
        ).toEqual([
            "2024-03-09T07:30:00.000Z",
            "2024-03-11T06:30:00.000Z",
            "2024-03-12T06:30:00.000Z",
        ]);
    });

    it.each([
        { scenario: "an hour no day has", byHour: [25] },
        { scenario: "an hour no instant can represent", byHour: [1e20] },
    ])("returns undefined for $scenario", ({ byHour }) => {
        expect(
            listRecurrenceOccurrences({
                rule: {
                    start: new Date("2026-01-01T00:00:00Z"),
                    frequency: "daily",
                    byHour,
                },
                start: new Date("2026-01-01T00:00:00Z"),
                end: new Date("2026-01-05T00:00:00Z"),
            }),
        ).toBeUndefined();
    });

    it("resolves positive, negative, and unmatched week numbers", () => {
        expect(
            iso(
                listRecurrenceOccurrences({
                    rule: {
                        start: new Date("2026-01-05T09:00:00Z"),
                        frequency: "yearly",
                        byWeekNumber: [20, 53, -1],
                        count: 4,
                    },
                    ...wholeYear,
                }),
            ),
        ).toEqual([
            "2026-05-11T09:00:00.000Z",
            "2026-12-28T09:00:00.000Z",
            "2027-05-17T09:00:00.000Z",
            "2027-12-27T09:00:00.000Z",
        ]);
    });

    it("uses the listed weekdays inside a week number", () => {
        expect(
            iso(
                listRecurrenceOccurrences({
                    rule: {
                        start: new Date("2026-01-05T09:00:00Z"),
                        frequency: "yearly",
                        byWeekNumber: [1],
                        byWeekday: [{ weekday: 3 }],
                        count: 2,
                    },
                    ...wholeYear,
                }),
            ),
        ).toEqual(["2027-01-06T09:00:00.000Z", "2028-01-05T09:00:00.000Z"]);
    });

    it.each([
        {
            scenario: "the last Friday of each month",
            byWeekday: [{ weekday: 5, occurrence: -1 }],
            expected: [
                "2026-01-30T09:00:00.000Z",
                "2026-02-27T09:00:00.000Z",
                "2026-03-27T09:00:00.000Z",
            ],
        },
        {
            scenario: "a fifth Monday that is missing plus a first Friday",
            byWeekday: [
                { weekday: 1, occurrence: 5 },
                { weekday: 5, occurrence: 1 },
            ],
            expected: [
                "2026-01-02T09:00:00.000Z",
                "2026-02-06T09:00:00.000Z",
                "2026-03-06T09:00:00.000Z",
            ],
        },
        {
            scenario:
                "a minus-five Monday that exists only in March plus a first Friday",
            byWeekday: [
                { weekday: 1, occurrence: -5 },
                { weekday: 5, occurrence: 1 },
            ],
            expected: [
                "2026-01-02T09:00:00.000Z",
                "2026-02-06T09:00:00.000Z",
                "2026-03-02T09:00:00.000Z",
            ],
        },
    ] as const)("expands $scenario", ({ byWeekday, expected }) => {
        expect(
            iso(
                listRecurrenceOccurrences({
                    rule: {
                        start: new Date("2026-01-01T09:00:00Z"),
                        frequency: "monthly",
                        byWeekday,
                        count: 3,
                    },
                    ...wholeYear,
                }),
            ),
        ).toEqual(expected);
    });

    it("repeats on the start weekday when a weekly rule names none", () => {
        expect(
            iso(
                listRecurrenceOccurrences({
                    rule: {
                        start: new Date("2026-11-26T09:00:00Z"),
                        frequency: "weekly",
                        count: 3,
                    },
                    ...wholeYear,
                }),
            ),
        ).toEqual([
            "2026-11-26T09:00:00.000Z",
            "2026-12-03T09:00:00.000Z",
            "2026-12-10T09:00:00.000Z",
        ]);
    });

    it("uses weekStart to choose the week of a biweekly rule", () => {
        const window = {
            start: new Date("1997-08-01T00:00:00Z"),
            end: new Date("1997-09-15T00:00:00Z"),
        };
        const rule = {
            start: new Date("1997-08-05T09:00:00Z"),
            frequency: "weekly" as const,
            interval: 2,
            count: 4,
            byWeekday: [{ weekday: 2 as const }, { weekday: 7 as const }],
        };

        expect(
            iso(
                listRecurrenceOccurrences({
                    rule: { ...rule, weekStart: 7 },
                    ...window,
                }),
            ),
        ).toEqual([
            "1997-08-05T09:00:00.000Z",
            "1997-08-17T09:00:00.000Z",
            "1997-08-19T09:00:00.000Z",
            "1997-08-31T09:00:00.000Z",
        ]);
        expect(
            iso(
                listRecurrenceOccurrences({
                    rule: { ...rule, weekStart: 1 },
                    ...window,
                }),
            ),
        ).toEqual([
            "1997-08-05T09:00:00.000Z",
            "1997-08-10T09:00:00.000Z",
            "1997-08-19T09:00:00.000Z",
            "1997-08-24T09:00:00.000Z",
        ]);
    });

    it("keeps a weekly rule in years 0 through 99", () => {
        const start = new Date(Date.UTC(99, 7, 5, 9));
        start.setUTCFullYear(99, 7, 5);
        start.setUTCHours(9, 0, 0, 0);
        const end = new Date(start.getTime());
        end.setUTCDate(end.getUTCDate() + 14);

        expect(
            iso(
                listRecurrenceOccurrences({
                    rule: {
                        start,
                        frequency: "weekly",
                        byWeekday: [{ weekday: 3 }],
                        count: 2,
                    },
                    start,
                    end,
                }),
            ),
        ).toEqual(["0099-08-05T09:00:00.000Z", "0099-08-12T09:00:00.000Z"]);
    });

    it.each([
        {
            scenario: "the last position",
            bySetPosition: [-1],
            expected: ["2026-01-30T09:00:00.000Z", "2026-02-27T09:00:00.000Z"],
        },
        {
            scenario: "the first position and one past the end",
            bySetPosition: [1, 99],
            expected: ["2026-01-01T09:00:00.000Z", "2026-02-02T09:00:00.000Z"],
        },
    ])(
        "selects $scenario of each month's weekdays",
        ({ bySetPosition, expected }) => {
            expect(
                iso(
                    listRecurrenceOccurrences({
                        rule: {
                            start: new Date("2026-01-01T09:00:00Z"),
                            frequency: "monthly",
                            byWeekday: [1, 2, 3, 4, 5].map((weekday) => ({
                                weekday: weekday as 1 | 2 | 3 | 4 | 5,
                            })),
                            bySetPosition,
                            count: 2,
                        },
                        ...wholeYear,
                    }),
                ),
            ).toEqual(expected);
        },
    );

    it("leaves out an extra date that is also excluded", () => {
        expect(
            iso(
                listRecurrenceOccurrences({
                    rule: {
                        start: new Date("2026-01-01T09:00:00Z"),
                        frequency: "daily",
                        count: 2,
                        additionalDates: [
                            new Date("2026-02-01T09:00:00Z"),
                            new Date("2026-03-01T09:00:00Z"),
                        ],
                        excludedDates: [new Date("2026-03-01T09:00:00Z")],
                    },
                    ...wholeYear,
                }),
            ),
        ).toEqual([
            "2026-01-01T09:00:00.000Z",
            "2026-01-02T09:00:00.000Z",
            "2026-02-01T09:00:00.000Z",
        ]);
    });
});

describe("listRecurrenceOccurrences several set positions", () => {
    it("returns the first and last weekday of each month in date order", () => {
        expect(
            iso(
                listRecurrenceOccurrences({
                    rule: {
                        start: new Date("2026-01-01T09:00:00Z"),
                        frequency: "monthly",
                        byWeekday: [1, 2, 3, 4, 5].map((weekday) => ({
                            weekday: weekday as 1 | 2 | 3 | 4 | 5,
                        })),
                        bySetPosition: [-1, 1],
                        count: 4,
                    },
                    start: new Date("2026-01-01T00:00:00Z"),
                    end: new Date("2027-01-01T00:00:00Z"),
                }),
            ),
        ).toEqual([
            "2026-01-01T09:00:00.000Z",
            "2026-01-30T09:00:00.000Z",
            "2026-02-02T09:00:00.000Z",
            "2026-02-27T09:00:00.000Z",
        ]);
    });
});

describe("listRecurrenceOccurrences yearly year-day", () => {
    const year2026 = {
        start: new Date("2026-01-01T00:00:00Z"),
        end: new Date("2027-01-01T00:00:00Z"),
    };

    it("lists FREQ=YEARLY;BYYEARDAY=100 as day 100 of the year", () => {
        expect(
            iso(
                listRecurrenceOccurrences({
                    rule: {
                        start: new Date("2026-01-01T00:00:00Z"),
                        frequency: "yearly",
                        byYearDay: [100],
                    },
                    start: new Date("2026-01-01T00:00:00Z"),
                    end: new Date("2026-12-31T00:00:00Z"),
                }),
            ),
        ).toEqual(["2026-04-10T00:00:00.000Z"]);
    });

    it("keeps the start time of day on the year day", () => {
        expect(
            iso(
                listRecurrenceOccurrences({
                    rule: {
                        start: new Date("2026-01-01T09:00:00Z"),
                        frequency: "yearly",
                        byYearDay: [100],
                    },
                    ...year2026,
                }),
            ),
        ).toEqual(["2026-04-10T09:00:00.000Z"]);
    });

    it("treats a negative year day as a count from the end of the year", () => {
        expect(
            iso(
                listRecurrenceOccurrences({
                    rule: {
                        start: new Date("2026-01-01T00:00:00Z"),
                        frequency: "yearly",
                        byYearDay: [-1, -2],
                    },
                    ...year2026,
                }),
            ),
        ).toEqual(["2026-12-30T00:00:00.000Z", "2026-12-31T00:00:00.000Z"]);
    });

    it("accepts day 366 and day 60 in a leap year", () => {
        expect(
            iso(
                listRecurrenceOccurrences({
                    rule: {
                        start: new Date("2024-01-01T00:00:00Z"),
                        frequency: "yearly",
                        byYearDay: [60, 366],
                    },
                    start: new Date("2024-01-01T00:00:00Z"),
                    end: new Date("2025-01-01T00:00:00Z"),
                }),
            ),
        ).toEqual(["2024-02-29T00:00:00.000Z", "2024-12-31T00:00:00.000Z"]);
    });

    it("skips day 366 in a common year and treats day 60 as 1 March", () => {
        expect(
            iso(
                listRecurrenceOccurrences({
                    rule: {
                        start: new Date("2026-01-01T00:00:00Z"),
                        frequency: "yearly",
                        byYearDay: [60, 366],
                    },
                    ...year2026,
                }),
            ),
        ).toEqual(["2026-03-01T00:00:00.000Z"]);
    });

    it("lists each requested year day and skips ones that do not exist", () => {
        expect(
            iso(
                listRecurrenceOccurrences({
                    rule: {
                        start: new Date("2026-01-01T00:00:00Z"),
                        frequency: "yearly",
                        byYearDay: [100, 200, 366, -366],
                    },
                    ...year2026,
                }),
            ),
        ).toEqual(["2026-04-10T00:00:00.000Z", "2026-07-19T00:00:00.000Z"]);
    });

    it("keeps a year day only when it also falls in BYMONTH", () => {
        expect(
            iso(
                listRecurrenceOccurrences({
                    rule: {
                        start: new Date("2026-01-01T00:00:00Z"),
                        frequency: "yearly",
                        byYearDay: [100, 200],
                        byMonth: [4],
                    },
                    ...year2026,
                }),
            ),
        ).toEqual(["2026-04-10T00:00:00.000Z"]);
        expect(
            listRecurrenceOccurrences({
                rule: {
                    start: new Date("2026-01-01T00:00:00Z"),
                    frequency: "yearly",
                    byYearDay: [100],
                    byMonth: [5],
                },
                ...year2026,
            }),
        ).toEqual([]);
    });

    it("stops after COUNT occurrences across years", () => {
        expect(
            iso(
                listRecurrenceOccurrences({
                    rule: {
                        start: new Date("2026-01-01T00:00:00Z"),
                        frequency: "yearly",
                        byYearDay: [100, 200],
                        count: 3,
                    },
                    start: new Date("2026-01-01T00:00:00Z"),
                    end: new Date("2030-01-01T00:00:00Z"),
                }),
            ),
        ).toEqual([
            "2026-04-10T00:00:00.000Z",
            "2026-07-19T00:00:00.000Z",
            "2027-04-10T00:00:00.000Z",
        ]);
    });

    it("includes an occurrence on UNTIL and drops later ones", () => {
        expect(
            iso(
                listRecurrenceOccurrences({
                    rule: {
                        start: new Date("2026-01-01T00:00:00Z"),
                        frequency: "yearly",
                        byYearDay: [100],
                        until: new Date("2027-04-10T00:00:00Z"),
                    },
                    start: new Date("2026-01-01T00:00:00Z"),
                    end: new Date("2030-01-01T00:00:00Z"),
                }),
            ),
        ).toEqual(["2026-04-10T00:00:00.000Z", "2027-04-10T00:00:00.000Z"]);
    });

    it("skips a year day that falls before the rule start", () => {
        expect(
            iso(
                listRecurrenceOccurrences({
                    rule: {
                        start: new Date("2026-06-01T00:00:00Z"),
                        frequency: "yearly",
                        byYearDay: [100, 200],
                    },
                    start: new Date("2026-01-01T00:00:00Z"),
                    end: new Date("2028-01-01T00:00:00Z"),
                }),
            ),
        ).toEqual([
            "2026-07-19T00:00:00.000Z",
            "2027-04-10T00:00:00.000Z",
            "2027-07-19T00:00:00.000Z",
        ]);
    });

    it("counts a negative year day from the end of every year", () => {
        expect(
            iso(
                listRecurrenceOccurrences({
                    rule: {
                        start: new Date("2026-12-30T00:00:00Z"),
                        frequency: "yearly",
                        byYearDay: [-1],
                        count: 2,
                    },
                    start: new Date("2026-12-01T00:00:00Z"),
                    end: new Date("2028-01-01T00:00:00Z"),
                }),
            ),
        ).toEqual(["2026-12-31T00:00:00.000Z", "2027-12-31T00:00:00.000Z"]);
    });

    it("returns one occurrence in the year for every valid year day", () => {
        fc.assert(
            fc.property(fc.integer({ min: 1, max: 365 }), (yearDay) => {
                const dates = listRecurrenceOccurrences({
                    rule: {
                        start: new Date("2026-01-01T00:00:00Z"),
                        frequency: "yearly",
                        byYearDay: [yearDay],
                    },
                    ...year2026,
                });
                if (dates?.length !== 1) return false;

                const date = dates[0] as Date;
                const start = Date.UTC(2026, 0, 1);
                return date.getTime() === start + (yearDay - 1) * 86_400_000;
            }),
            { numRuns: 40, seed: 20_261_130 },
        );
    });

    it("lists a long range of year days without exceeding the occurrence limit", () => {
        const dates = listRecurrenceOccurrences({
            rule: {
                start: new Date("2026-01-01T00:00:00Z"),
                frequency: "yearly",
                byYearDay: [100],
            },
            start: new Date("2026-01-01T00:00:00Z"),
            end: new Date("2226-01-01T00:00:00Z"),
            limit: 200,
        });

        expect(dates).toHaveLength(200);
        expect(dates?.[0]?.toISOString()).toBe("2026-04-10T00:00:00.000Z");
        expect(dates?.[199]?.toISOString()).toBe("2225-04-10T00:00:00.000Z");
    });

    it("limits a daily rule to the named weekdays and month days", () => {
        expect(
            iso(
                listRecurrenceOccurrences({
                    rule: {
                        start: new Date("2026-01-05T09:00:00Z"),
                        frequency: "daily",
                        byWeekday: [
                            { weekday: 1 },
                            { weekday: 3 },
                            { weekday: 5 },
                        ],
                        count: 3,
                    },
                    start: new Date("2026-01-01T00:00:00Z"),
                    end: new Date("2026-02-01T00:00:00Z"),
                }),
            ),
        ).toEqual([
            "2026-01-05T09:00:00.000Z",
            "2026-01-07T09:00:00.000Z",
            "2026-01-09T09:00:00.000Z",
        ]);
        expect(
            iso(
                listRecurrenceOccurrences({
                    rule: {
                        start: new Date("2026-01-13T09:00:00Z"),
                        frequency: "monthly",
                        byMonthDay: [13],
                        byWeekday: [{ weekday: 5 }],
                        count: 1,
                    },
                    start: new Date("2026-01-01T00:00:00Z"),
                    end: new Date("2027-01-01T00:00:00Z"),
                }),
            ),
        ).toEqual(["2026-02-13T09:00:00.000Z"]);
    });

    it("does not invent a day when the weekday does not occur", () => {
        expect(
            iso(
                listRecurrenceOccurrences({
                    rule: {
                        start: new Date("2026-01-01T09:00:00Z"),
                        frequency: "monthly",
                        byWeekday: [{ weekday: 1, occurrence: 5 }],
                        count: 2,
                    },
                    start: new Date("2026-01-01T00:00:00Z"),
                    end: new Date("2027-01-01T00:00:00Z"),
                }),
            ),
        ).toEqual(["2026-03-30T09:00:00.000Z", "2026-06-29T09:00:00.000Z"]);
    });
});

describe("listRecurrenceOccurrences skips a month or year without the day", () => {
    const list = (rule: RecurrenceRuleType, end: string): string[] =>
        iso(
            listRecurrenceOccurrences({
                rule,
                start: new Date("2020-01-01T00:00:00Z"),
                end: new Date(end),
            }),
        );

    it("repeats a monthly rule on the 31st only in months that have one", () => {
        expect(
            list(
                {
                    start: new Date("2024-01-31T09:00:00Z"),
                    frequency: "monthly",
                    count: 5,
                },
                "2026-01-01T00:00:00Z",
            ),
        ).toEqual([
            "2024-01-31T09:00:00.000Z",
            "2024-03-31T09:00:00.000Z",
            "2024-05-31T09:00:00.000Z",
            "2024-07-31T09:00:00.000Z",
            "2024-08-31T09:00:00.000Z",
        ]);
    });

    it("skips BYMONTHDAY=31 and 29 through 31 in short months", () => {
        expect(
            list(
                {
                    start: new Date("2023-01-31T00:00:00Z"),
                    frequency: "monthly",
                    byMonthDay: [31],
                    count: 4,
                },
                "2025-01-01T00:00:00Z",
            ),
        ).toEqual([
            "2023-01-31T00:00:00.000Z",
            "2023-03-31T00:00:00.000Z",
            "2023-05-31T00:00:00.000Z",
            "2023-07-31T00:00:00.000Z",
        ]);
        expect(
            list(
                {
                    start: new Date("2023-01-29T00:00:00Z"),
                    frequency: "monthly",
                    byMonthDay: [29, 30, 31],
                    count: 6,
                },
                "2025-01-01T00:00:00Z",
            ),
        ).toEqual([
            "2023-01-29T00:00:00.000Z",
            "2023-01-30T00:00:00.000Z",
            "2023-01-31T00:00:00.000Z",
            "2023-03-29T00:00:00.000Z",
            "2023-03-30T00:00:00.000Z",
            "2023-03-31T00:00:00.000Z",
        ]);
    });

    it("counts a step from the start, never from a month that was cut short", () => {
        expect(
            list(
                {
                    start: new Date("2024-01-31T00:00:00Z"),
                    frequency: "monthly",
                    interval: 2,
                },
                "2025-03-01T00:00:00Z",
            ),
        ).toEqual([
            "2024-01-31T00:00:00.000Z",
            "2024-03-31T00:00:00.000Z",
            "2024-05-31T00:00:00.000Z",
            "2024-07-31T00:00:00.000Z",
            "2025-01-31T00:00:00.000Z",
        ]);
    });

    it("repeats 29 February only in leap years, including a step of four", () => {
        expect(
            list(
                {
                    start: new Date("2024-02-29T00:00:00Z"),
                    frequency: "yearly",
                    interval: 4,
                },
                "2041-01-01T00:00:00Z",
            ),
        ).toEqual([
            "2024-02-29T00:00:00.000Z",
            "2028-02-29T00:00:00.000Z",
            "2032-02-29T00:00:00.000Z",
            "2036-02-29T00:00:00.000Z",
            "2040-02-29T00:00:00.000Z",
        ]);
        expect(
            list(
                {
                    start: new Date("2096-02-29T00:00:00Z"),
                    frequency: "yearly",
                },
                "2105-01-01T00:00:00Z",
            ),
        ).toEqual(["2096-02-29T00:00:00.000Z", "2104-02-29T00:00:00.000Z"]);
    });
});

describe("listRecurrenceOccurrences yearly expansion", () => {
    const list = (rule: RecurrenceRuleType, end: string): string[] =>
        iso(
            listRecurrenceOccurrences({
                rule,
                start: new Date("2025-01-01T00:00:00Z"),
                end: new Date(end),
            }),
        );

    it("expands BYDAY over the whole year", () => {
        expect(
            list(
                {
                    start: new Date("2026-01-05T09:00:00Z"),
                    frequency: "yearly",
                    byWeekday: [{ weekday: 1 }],
                    count: 3,
                },
                "2030-01-01T00:00:00Z",
            ),
        ).toEqual([
            "2026-01-05T09:00:00.000Z",
            "2026-01-12T09:00:00.000Z",
            "2026-01-19T09:00:00.000Z",
        ]);
        expect(
            list(
                {
                    start: new Date("2026-01-01T09:00:00Z"),
                    frequency: "yearly",
                    byWeekday: [{ weekday: 1 }],
                    byMonth: [12],
                },
                "2027-01-01T00:00:00Z",
            ),
        ).toEqual([
            "2026-12-07T09:00:00.000Z",
            "2026-12-14T09:00:00.000Z",
            "2026-12-21T09:00:00.000Z",
            "2026-12-28T09:00:00.000Z",
        ]);
    });

    it("counts a BYDAY number inside the year, or inside each BYMONTH month", () => {
        expect(
            list(
                {
                    start: new Date("2026-01-01T09:00:00Z"),
                    frequency: "yearly",
                    byWeekday: [{ weekday: 1, occurrence: 20 }],
                },
                "2028-01-01T00:00:00Z",
            ),
        ).toEqual(["2026-05-18T09:00:00.000Z", "2027-05-17T09:00:00.000Z"]);
        expect(
            list(
                {
                    start: new Date("2026-01-01T09:00:00Z"),
                    frequency: "yearly",
                    byWeekday: [{ weekday: 7, occurrence: -1 }],
                    byMonth: [3, 10],
                },
                "2027-12-31T00:00:00Z",
            ),
        ).toEqual([
            "2026-03-29T09:00:00.000Z",
            "2026-10-25T09:00:00.000Z",
            "2027-03-28T09:00:00.000Z",
            "2027-10-31T09:00:00.000Z",
        ]);
    });

    it("expands BYMONTHDAY over every month and limits it by BYDAY", () => {
        expect(
            list(
                {
                    start: new Date("2026-01-01T09:00:00Z"),
                    frequency: "yearly",
                    byMonthDay: [1],
                    count: 14,
                },
                "2030-01-01T00:00:00Z",
            ).slice(10),
        ).toEqual([
            "2026-11-01T09:00:00.000Z",
            "2026-12-01T09:00:00.000Z",
            "2027-01-01T09:00:00.000Z",
            "2027-02-01T09:00:00.000Z",
        ]);
        expect(
            list(
                {
                    start: new Date("2026-01-01T09:00:00Z"),
                    frequency: "yearly",
                    byMonthDay: [13],
                    byWeekday: [{ weekday: 5 }],
                },
                "2027-12-31T00:00:00Z",
            ),
        ).toEqual([
            "2026-02-13T09:00:00.000Z",
            "2026-03-13T09:00:00.000Z",
            "2026-11-13T09:00:00.000Z",
            "2027-08-13T09:00:00.000Z",
        ]);
    });

    it("expands BYMONTH over the days of the start", () => {
        expect(
            list(
                {
                    start: new Date("2026-01-15T09:00:00Z"),
                    frequency: "yearly",
                    byMonth: [3, 9],
                },
                "2027-12-31T00:00:00Z",
            ),
        ).toEqual([
            "2026-03-15T09:00:00.000Z",
            "2026-09-15T09:00:00.000Z",
            "2027-03-15T09:00:00.000Z",
            "2027-09-15T09:00:00.000Z",
        ]);
    });

    it("limits BYYEARDAY by BYDAY, BYMONTHDAY, and BYMONTH", () => {
        const base = {
            start: new Date("2026-01-01T00:00:00Z"),
            frequency: "yearly" as const,
            byYearDay: [1, 100, 200, 300],
        };
        expect(list({ ...base }, "2026-12-31T00:00:00Z")).toEqual([
            "2026-01-01T00:00:00.000Z",
            "2026-04-10T00:00:00.000Z",
            "2026-07-19T00:00:00.000Z",
            "2026-10-27T00:00:00.000Z",
        ]);
        expect(
            list(
                { ...base, byWeekday: [{ weekday: 5 }, { weekday: 2 }] },
                "2026-12-31T00:00:00Z",
            ),
        ).toEqual(["2026-04-10T00:00:00.000Z", "2026-10-27T00:00:00.000Z"]);
        expect(
            list({ ...base, byMonthDay: [10, 19] }, "2026-12-31T00:00:00Z"),
        ).toEqual(["2026-04-10T00:00:00.000Z", "2026-07-19T00:00:00.000Z"]);
        expect(
            list(
                {
                    ...base,
                    byMonthDay: [10],
                    byWeekday: [{ weekday: 1 }],
                },
                "2026-12-31T00:00:00Z",
            ),
        ).toEqual([]);
    });
});

describe("listRecurrenceOccurrences reaches a window far from the start", () => {
    const window = {
        start: new Date("2026-12-01T00:00:00Z"),
        end: new Date("2026-12-06T00:00:00Z"),
    };

    it.each([
        {
            start: "1950-01-01T09:00:00Z",
            frequency: "daily" as const,
            interval: 1,
            expected: [
                "2026-12-01T09:00:00.000Z",
                "2026-12-02T09:00:00.000Z",
                "2026-12-03T09:00:00.000Z",
                "2026-12-04T09:00:00.000Z",
                "2026-12-05T09:00:00.000Z",
            ],
        },
        {
            start: "1950-01-01T09:00:00Z",
            frequency: "daily" as const,
            interval: 3,
            expected: ["2026-12-03T09:00:00.000Z"],
        },
        {
            start: "1950-01-06T09:00:00Z",
            frequency: "weekly" as const,
            interval: 1,
            expected: ["2026-12-04T09:00:00.000Z"],
        },
        {
            start: "1950-01-01T09:00:00Z",
            frequency: "monthly" as const,
            interval: 1,
            expected: ["2026-12-01T09:00:00.000Z"],
        },
        {
            start: "1950-01-01T09:00:00Z",
            frequency: "hourly" as const,
            interval: 24,
            expected: [
                "2026-12-01T09:00:00.000Z",
                "2026-12-02T09:00:00.000Z",
                "2026-12-03T09:00:00.000Z",
                "2026-12-04T09:00:00.000Z",
                "2026-12-05T09:00:00.000Z",
            ],
        },
    ])(
        "lists a $frequency rule with interval $interval that began in 1950",
        ({ start, frequency, interval, expected }) => {
            expect(
                iso(
                    listRecurrenceOccurrences({
                        rule: { start: new Date(start), frequency, interval },
                        ...window,
                    }),
                ),
            ).toEqual(expected);
        },
    );

    it("counts a COUNT rule from its start", () => {
        const rule = {
            start: new Date("1990-01-15T09:00:00Z"),
            frequency: "monthly" as const,
            count: 400,
        };
        const all = listRecurrenceOccurrences({
            rule,
            start: new Date("1980-01-01T00:00:00Z"),
            end: new Date("2100-01-01T00:00:00Z"),
        });
        expect(all).toHaveLength(400);
        expect(all?.[399]?.toISOString()).toBe("2023-04-15T09:00:00.000Z");
        expect(
            iso(
                listRecurrenceOccurrences({
                    rule,
                    start: new Date("2023-02-01T00:00:00Z"),
                    end: new Date("2100-01-01T00:00:00Z"),
                }),
            ),
        ).toEqual([
            "2023-02-15T09:00:00.000Z",
            "2023-03-15T09:00:00.000Z",
            "2023-04-15T09:00:00.000Z",
        ]);
    });
});

describe("listRecurrenceOccurrences steps sub-daily rules in elapsed time", () => {
    const newYork = "America/New_York";
    const list = (
        rule: RecurrenceRuleType,
        start: string,
        end: string,
    ): string[] =>
        iso(
            listRecurrenceOccurrences({
                rule,
                start: new Date(start),
                end: new Date(end),
            }),
        );

    it("keeps both passes of the repeated hour when it steps hourly", () => {
        expect(
            list(
                {
                    start: new Date("2024-11-03T04:00:00Z"),
                    timeZone: newYork,
                    frequency: "hourly",
                    count: 5,
                },
                "2024-11-03T00:00:00Z",
                "2024-11-04T00:00:00Z",
            ),
        ).toEqual([
            "2024-11-03T04:00:00.000Z",
            "2024-11-03T05:00:00.000Z",
            "2024-11-03T06:00:00.000Z",
            "2024-11-03T07:00:00.000Z",
            "2024-11-03T08:00:00.000Z",
        ]);
    });

    it("steps minutely and secondly across the spring-forward gap", () => {
        expect(
            list(
                {
                    start: new Date("2024-03-10T06:58:00Z"),
                    timeZone: newYork,
                    frequency: "minutely",
                    interval: 2,
                    count: 3,
                },
                "2024-03-10T00:00:00Z",
                "2024-03-11T00:00:00Z",
            ),
        ).toEqual([
            "2024-03-10T06:58:00.000Z",
            "2024-03-10T07:00:00.000Z",
            "2024-03-10T07:02:00.000Z",
        ]);
        expect(
            list(
                {
                    start: new Date("2024-11-03T05:59:58Z"),
                    timeZone: newYork,
                    frequency: "secondly",
                    count: 4,
                },
                "2024-11-03T00:00:00Z",
                "2024-11-04T00:00:00Z",
            ),
        ).toEqual([
            "2024-11-03T05:59:58.000Z",
            "2024-11-03T05:59:59.000Z",
            "2024-11-03T06:00:00.000Z",
            "2024-11-03T06:00:01.000Z",
        ]);
    });

    it("expands BYMINUTE inside the repeated hour and limits by BYHOUR on its wall clock", () => {
        expect(
            list(
                {
                    start: new Date("2024-11-03T05:00:00Z"),
                    timeZone: newYork,
                    frequency: "hourly",
                    byMinute: [0, 30],
                    count: 6,
                },
                "2024-11-03T00:00:00Z",
                "2024-11-04T00:00:00Z",
            ),
        ).toEqual([
            "2024-11-03T05:00:00.000Z",
            "2024-11-03T05:30:00.000Z",
            "2024-11-03T06:00:00.000Z",
            "2024-11-03T06:30:00.000Z",
            "2024-11-03T07:00:00.000Z",
            "2024-11-03T07:30:00.000Z",
        ]);
        expect(
            list(
                {
                    start: new Date("2024-11-03T04:00:00Z"),
                    timeZone: newYork,
                    frequency: "hourly",
                    byHour: [1],
                },
                "2024-11-03T00:00:00Z",
                "2024-11-04T00:00:00Z",
            ),
        ).toEqual(["2024-11-03T05:00:00.000Z", "2024-11-03T06:00:00.000Z"]);
    });

    it("keeps the wall clock when it steps daily", () => {
        expect(
            list(
                {
                    start: new Date("2024-11-02T05:30:00Z"),
                    timeZone: newYork,
                    frequency: "daily",
                    count: 3,
                },
                "2024-11-01T00:00:00Z",
                "2024-11-10T00:00:00Z",
            ),
        ).toEqual([
            "2024-11-02T05:30:00.000Z",
            "2024-11-03T05:30:00.000Z",
            "2024-11-04T06:30:00.000Z",
        ]);
    });

    it("skips whole days that BYMONTHDAY rules out, however long the rule runs", () => {
        expect(
            list(
                {
                    start: new Date("2026-01-01T00:00:00Z"),
                    frequency: "secondly",
                    byMonth: [3],
                    byMonthDay: [5],
                    byHour: [4],
                    byMinute: [10],
                    count: 3,
                },
                "2026-01-01T00:00:00Z",
                "2027-01-01T00:00:00Z",
            ),
        ).toEqual([
            "2026-03-05T04:10:00.000Z",
            "2026-03-05T04:10:01.000Z",
            "2026-03-05T04:10:02.000Z",
        ]);
    });
});

describe("listRecurrenceOccurrences count, EXDATE, and RDATE", () => {
    const base = {
        start: new Date("2026-01-01T09:00:00Z"),
        frequency: "daily" as const,
    };
    const list = (rule: RecurrenceRuleType): string[] =>
        iso(
            listRecurrenceOccurrences({
                rule,
                start: new Date("2025-01-01T00:00:00Z"),
                end: new Date("2027-01-01T00:00:00Z"),
            }),
        );

    it("counts occurrences before EXDATE removes them", () => {
        expect(
            list({
                ...base,
                count: 3,
                excludedDates: [new Date("2026-01-02T09:00:00Z")],
            }),
        ).toEqual(["2026-01-01T09:00:00.000Z", "2026-01-03T09:00:00.000Z"]);
    });

    it("does not count an RDATE and keeps it when it falls after the count", () => {
        expect(
            list({
                ...base,
                count: 2,
                additionalDates: [
                    new Date("2026-06-01T09:30:00Z"),
                    new Date("2026-01-01T12:00:00Z"),
                ],
            }),
        ).toEqual([
            "2026-01-01T09:00:00.000Z",
            "2026-01-01T12:00:00.000Z",
            "2026-01-02T09:00:00.000Z",
            "2026-06-01T09:30:00.000Z",
        ]);
    });

    it("keeps an RDATE after UNTIL and lists an RDATE once when the rule has it too", () => {
        expect(
            list({
                ...base,
                until: new Date("2026-01-02T09:00:00Z"),
                additionalDates: [
                    new Date("2026-01-02T09:00:00Z"),
                    new Date("2026-03-01T09:00:00Z"),
                ],
            }),
        ).toEqual([
            "2026-01-01T09:00:00.000Z",
            "2026-01-02T09:00:00.000Z",
            "2026-03-01T09:00:00.000Z",
        ]);
    });

    it("ignores an RDATE before the start, which is the first instance", () => {
        expect(
            list({
                ...base,
                count: 1,
                additionalDates: [new Date("2025-12-25T09:00:00Z")],
            }),
        ).toEqual(["2026-01-01T09:00:00.000Z"]);
    });
});

describe("listRecurrenceOccurrences arguments", () => {
    const rule = {
        start: new Date("2026-11-26T09:00:00Z"),
        frequency: "daily" as const,
    };
    const between = {
        start: new Date("2026-11-26T00:00:00Z"),
        end: new Date("2026-12-06T00:00:00Z"),
    };

    it("names limit as the number to raise in its error", () => {
        expect(() =>
            listRecurrenceOccurrences({ rule, ...between, limit: 3 }),
        ).toThrow(
            'listRecurrenceOccurrences: expected "limit" to be at least the number of occurrences in the interval, but received 3.',
        );
    });

    it("returns undefined for a start or end that is not a real date", () => {
        for (const bad of [
            "nope",
            Number.NaN,
            null,
            new Date(Number.NaN),
            {},
        ]) {
            expect(
                listRecurrenceOccurrences({
                    rule,
                    ...between,
                    start: bad as never,
                }),
            ).toBeUndefined();
            expect(
                listRecurrenceOccurrences({
                    rule,
                    ...between,
                    end: bad as never,
                }),
            ).toBeUndefined();
        }
    });

    it("reads a date-only start and end as midnight in the rule's zone", () => {
        expect(
            iso(
                listRecurrenceOccurrences({
                    rule: {
                        start: new Date("2026-11-26T14:00:00Z"),
                        timeZone: "America/New_York",
                        frequency: "daily",
                    },
                    start: "2026-11-27",
                    end: "2026-11-29",
                }),
            ),
        ).toEqual(["2026-11-27T14:00:00.000Z", "2026-11-28T14:00:00.000Z"]);
    });

    it("checks options before data", () => {
        expect(() =>
            listRecurrenceOccurrences({
                rule: { frequency: "daily" } as never,
                ...between,
                limit: 0,
            }),
        ).toThrow(RangeError);
        expect(() =>
            listRecurrenceOccurrences({
                rule: { ...rule, timeZone: "Mars/Base", interval: 0 },
                ...between,
            }),
        ).toThrow(
            'listRecurrenceOccurrences: expected "rule.timeZone" to be an IANA time zone or ±HH:mm offset, but received "Mars/Base".',
        );
        expect(() =>
            listRecurrenceOccurrences({ rule: null as never, ...between }),
        ).toThrow(
            'listRecurrenceOccurrences: expected "rule" to be a recurrence rule, but received null.',
        );
    });

    const start = new Date("2026-01-01T09:00:00Z");
    it.each([
        {
            scenario: "a zero interval",
            rule: { start, frequency: "daily", interval: 0 },
        },
        {
            scenario: "a fractional interval",
            rule: { start, frequency: "daily", interval: 1.5 },
        },
        {
            scenario: "COUNT with UNTIL",
            rule: { start, frequency: "daily", count: 1, until: start },
        },
        {
            scenario: "a zero COUNT",
            rule: { start, frequency: "daily", count: 0 },
        },
        {
            scenario: "an unknown frequency",
            rule: { start, frequency: "fortnightly" },
        },
        { scenario: "a missing frequency", rule: { start } },
        {
            scenario: "an invalid start",
            rule: { start: new Date(Number.NaN), frequency: "daily" },
        },
        {
            scenario: "a start that is not a Date",
            rule: { start: "2026-01-01", frequency: "daily" },
        },
        {
            scenario: "BYMONTH 13",
            rule: { start, frequency: "yearly", byMonth: [13] },
        },
        {
            scenario: "an empty BYMONTH",
            rule: { start, frequency: "yearly", byMonth: [] },
        },
        {
            scenario: "a BYMONTH that is not a list",
            rule: { start, frequency: "yearly", byMonth: 3 },
        },
        {
            scenario: "BYHOUR 24",
            rule: { start, frequency: "daily", byHour: [24] },
        },
        {
            scenario: "BYMINUTE -1",
            rule: { start, frequency: "daily", byMinute: [-1] },
        },
        {
            scenario: "BYMONTHDAY 0",
            rule: { start, frequency: "monthly", byMonthDay: [0] },
        },
        {
            scenario: "BYMONTHDAY 32",
            rule: { start, frequency: "monthly", byMonthDay: [32] },
        },
        {
            scenario: "BYYEARDAY 367",
            rule: { start, frequency: "yearly", byYearDay: [367] },
        },
        {
            scenario: "BYWEEKNO 54",
            rule: { start, frequency: "yearly", byWeekNumber: [54] },
        },
        {
            scenario: "BYSETPOS 0",
            rule: {
                start,
                frequency: "monthly",
                byMonthDay: [1],
                bySetPosition: [0],
            },
        },
        {
            scenario: "BYSETPOS alone",
            rule: { start, frequency: "monthly", bySetPosition: [1] },
        },
        {
            scenario: "BYWEEKNO with a month frequency",
            rule: { start, frequency: "monthly", byWeekNumber: [1] },
        },
        {
            scenario: "BYYEARDAY with a daily frequency",
            rule: { start, frequency: "daily", byYearDay: [1] },
        },
        {
            scenario: "BYYEARDAY with a monthly frequency",
            rule: { start, frequency: "monthly", byYearDay: [1] },
        },
        {
            scenario: "BYMONTHDAY with a weekly frequency",
            rule: { start, frequency: "weekly", byMonthDay: [1] },
        },
        {
            scenario: "a numbered BYDAY with a weekly frequency",
            rule: {
                start,
                frequency: "weekly",
                byWeekday: [{ weekday: 1, occurrence: 1 }],
            },
        },
        {
            scenario: "a numbered BYDAY with BYWEEKNO",
            rule: {
                start,
                frequency: "yearly",
                byWeekNumber: [1],
                byWeekday: [{ weekday: 1, occurrence: 1 }],
            },
        },
        {
            scenario: "a BYDAY number of 0",
            rule: {
                start,
                frequency: "monthly",
                byWeekday: [{ weekday: 1, occurrence: 0 }],
            },
        },
        {
            scenario: "a weekday of 8",
            rule: { start, frequency: "weekly", byWeekday: [{ weekday: 8 }] },
        },
        {
            scenario: "a BYDAY item that is not an object",
            rule: { start, frequency: "weekly", byWeekday: [null] },
        },
        {
            scenario: "a WKST of 0",
            rule: { start, frequency: "weekly", weekStart: 0 },
        },
        {
            scenario: "an UNTIL that is not a date",
            rule: { start, frequency: "daily", until: "2027-01-01" },
        },
        {
            scenario: "excluded dates that are not an array",
            rule: { start, frequency: "daily", excludedDates: start },
        },
        {
            scenario: "an extra date that is invalid",
            rule: {
                start,
                frequency: "daily",
                additionalDates: [new Date(Number.NaN)],
            },
        },
    ])("returns undefined for $scenario", ({ rule: junk }) => {
        expect(
            listRecurrenceOccurrences({ rule: junk as never, ...between }),
        ).toBeUndefined();
        expect(
            getNextRecurrenceOccurrence({ rule: junk as never, now: start }),
        ).toBeUndefined();
        expect(
            getPreviousRecurrenceOccurrence({
                rule: junk as never,
                now: start,
            }),
        ).toBeUndefined();
        expect(describeRecurrenceRule(junk as never)).toBeUndefined();
        expect(formatRecurrenceRule(junk as never)).toBeUndefined();
    });

    it("stops at the end of the Date range", () => {
        const last = new Date(8_640_000_000_000_000 - 1_000);
        expect(
            iso(
                listRecurrenceOccurrences({
                    rule: { start: last, frequency: "secondly" },
                    start: last,
                    end: new Date(8_640_000_000_000_000),
                }),
            ),
        ).toEqual([last.toISOString()]);
        expect(
            getNextRecurrenceOccurrence({
                rule: { start: last, frequency: "daily" },
                now: last,
            }),
        ).toBeUndefined();
        expect(
            listRecurrenceOccurrences({
                rule: {
                    start: new Date(8_640_000_000_000_000 - 86_400_000 * 40),
                    frequency: "yearly",
                    timeZone: "America/New_York",
                },
                start: new Date(0),
                end: new Date(8_640_000_000_000_000),
            }),
        ).toEqual([new Date(8_640_000_000_000_000 - 86_400_000 * 40)]);
    });
});

const millisecondsPerDay = 86_400_000;

/**
 * Walks every day from the start and tests it against the rule, with no
 * jumps and no expansion tables. It covers the rules that keep the wall
 * clock, in UTC, without week numbers and set positions.
 */
function walkDays({
    rule,
    end,
}: {
    rule: RecurrenceRuleType;
    end: number;
}): number[] {
    const start = rule.start.getTime();
    const first = new Date(start);
    const interval = rule.interval ?? 1;
    const weekStart = rule.weekStart ?? 1;
    const weekdayOf = (day: number): number =>
        ((new Date(day * millisecondsPerDay).getUTCDay() + 6) % 7) + 1;
    const weekBegin = (day: number): number =>
        day - ((weekdayOf(day) - weekStart + 7) % 7);
    const firstDay = Math.floor(start / millisecondsPerDay);
    const hours = rule.byHour ?? [first.getUTCHours()];
    const minutes = rule.byMinute ?? [first.getUTCMinutes()];
    const named =
        rule.byMonthDay !== undefined ||
        rule.byWeekday !== undefined ||
        rule.byYearDay !== undefined;
    const found: number[] = [];
    for (let day = firstDay; day * millisecondsPerDay < end; day += 1) {
        const date = new Date(day * millisecondsPerDay);
        const year = date.getUTCFullYear();
        const month = date.getUTCMonth() + 1;
        const dayOfMonth = date.getUTCDate();
        const monthLength = new Date(Date.UTC(year, month, 0)).getUTCDate();
        const yearStart = Date.UTC(year, 0, 1) / millisecondsPerDay;
        const yearLength =
            new Date(Date.UTC(year + 1, 0, 1)).getTime() / millisecondsPerDay -
            yearStart;
        const inPeriod = {
            daily: (day - firstDay) % interval === 0,
            weekly:
                ((weekBegin(day) - weekBegin(firstDay)) / 7) % interval === 0,
            monthly:
                ((year - first.getUTCFullYear()) * 12 +
                    month -
                    (first.getUTCMonth() + 1)) %
                    interval ===
                0,
            yearly: (year - first.getUTCFullYear()) % interval === 0,
        }[rule.frequency as "daily"];
        const signed = (value: number, length: number): number =>
            value > 0 ? value : length + value + 1;
        const matchesWeekday = rule.byWeekday?.some((item) => {
            if (item.weekday !== weekdayOf(day)) return false;
            if (item.occurrence === undefined) return true;

            const inYear =
                rule.frequency === "yearly" && rule.byMonth === undefined;
            const position = inYear ? day - yearStart + 1 : dayOfMonth;
            const length = inYear ? yearLength : monthLength;
            const index = Math.floor((position - 1) / 7) + 1;
            const fromEnd = Math.floor((length - position) / 7) + 1;

            return item.occurrence === index || item.occurrence === -fromEnd;
        });
        const keeps =
            inPeriod &&
            (rule.byMonth?.includes(month) ?? true) &&
            (rule.byMonthDay?.some(
                (value) => signed(value, monthLength) === dayOfMonth,
            ) ??
                true) &&
            (rule.byYearDay?.some(
                (value) => signed(value, yearLength) === day - yearStart + 1,
            ) ??
                true) &&
            (matchesWeekday ?? true) &&
            (named ||
                (rule.frequency === "daily"
                    ? true
                    : rule.frequency === "weekly"
                      ? weekdayOf(day) === weekdayOf(firstDay)
                      : dayOfMonth === first.getUTCDate() &&
                        (rule.frequency === "monthly" ||
                            rule.byMonth !== undefined ||
                            month === first.getUTCMonth() + 1)));
        if (!keeps) continue;

        for (const hour of hours) {
            for (const minute of minutes) {
                const instant =
                    day * millisecondsPerDay + (hour * 60 + minute) * 60_000;
                if (instant >= start && instant < end) found.push(instant);
            }
        }
    }

    found.sort((left, right) => left - right);
    const until = rule.until?.getTime() ?? Number.POSITIVE_INFINITY;
    const inRange = found.filter((instant) => instant <= until);

    return inRange.slice(0, rule.count ?? inRange.length);
}

describe("listRecurrenceOccurrences against a day-by-day walk", () => {
    const subset = (low: number, high: number, maximum: number) =>
        fc.uniqueArray(fc.integer({ min: low, max: high }), {
            minLength: 1,
            maxLength: maximum,
        });
    const rule = fc
        .record({
            frequency: fc.constantFrom(
                "daily" as const,
                "weekly" as const,
                "monthly" as const,
                "yearly" as const,
            ),
            interval: fc.option(fc.integer({ min: 1, max: 4 }), {
                nil: undefined,
            }),
            offset: fc.integer({ min: 0, max: 1_500 }),
            hour: fc.integer({ min: 0, max: 23 }),
            weekStart: fc.option(
                fc.integer({ min: 1, max: 7 }) as fc.Arbitrary<
                    1 | 2 | 3 | 4 | 5 | 6 | 7
                >,
                { nil: undefined },
            ),
            byMonth: fc.option(subset(1, 12, 3), { nil: undefined }),
            byMonthDay: fc.option(
                fc.uniqueArray(
                    fc.constantFrom(1, 15, 28, 29, 30, 31, -1, -2, -31),
                    { minLength: 1, maxLength: 3 },
                ),
                { nil: undefined },
            ),
            byYearDay: fc.option(
                fc.uniqueArray(fc.constantFrom(1, 60, 100, 366, -1, -100), {
                    minLength: 1,
                    maxLength: 3,
                }),
                { nil: undefined },
            ),
            byWeekday: fc.option(
                fc.array(
                    fc.record({
                        weekday: fc.integer({ min: 1, max: 7 }) as fc.Arbitrary<
                            1 | 2 | 3 | 4 | 5 | 6 | 7
                        >,
                        occurrence: fc.option(
                            fc.constantFrom(1, 2, 5, -1, -2, 10, -10, 53),
                            { nil: undefined },
                        ),
                    }),
                    { minLength: 1, maxLength: 3 },
                ),
                { nil: undefined },
            ),
            byHour: fc.option(subset(0, 23, 2), { nil: undefined }),
            end: fc.constantFrom(
                "count" as const,
                "until" as const,
                "none" as const,
            ),
            limit: fc.integer({ min: 1, max: 12 }),
            untilDays: fc.integer({ min: 1, max: 800 }),
        })
        .map((sample): RecurrenceRuleType => {
            const start = new Date(
                Date.UTC(2022, 0, 1, sample.hour) +
                    sample.offset * millisecondsPerDay,
            );
            const ordinals =
                sample.frequency === "monthly" || sample.frequency === "yearly";
            return {
                start,
                frequency: sample.frequency,
                ...(sample.interval === undefined
                    ? {}
                    : { interval: sample.interval }),
                ...(sample.weekStart === undefined
                    ? {}
                    : { weekStart: sample.weekStart }),
                ...(sample.byMonth === undefined
                    ? {}
                    : { byMonth: sample.byMonth }),
                ...(sample.byMonthDay === undefined ||
                sample.frequency === "weekly"
                    ? {}
                    : { byMonthDay: sample.byMonthDay }),
                ...(sample.byYearDay === undefined ||
                sample.frequency !== "yearly"
                    ? {}
                    : { byYearDay: sample.byYearDay }),
                ...(sample.byWeekday === undefined
                    ? {}
                    : {
                          byWeekday: sample.byWeekday.map((item) =>
                              ordinals &&
                              item.occurrence !== undefined &&
                              (Math.abs(item.occurrence) <= 5 ||
                                  (sample.frequency === "yearly" &&
                                      sample.byMonth === undefined))
                                  ? {
                                        weekday: item.weekday,
                                        occurrence: item.occurrence,
                                    }
                                  : { weekday: item.weekday },
                          ),
                      }),
                ...(sample.byHour === undefined
                    ? {}
                    : { byHour: sample.byHour }),
                ...(sample.end === "count" ? { count: sample.limit } : {}),
                ...(sample.end === "until"
                    ? {
                          until: new Date(
                              start.getTime() +
                                  sample.untilDays * millisecondsPerDay,
                          ),
                      }
                    : {}),
            };
        });

    // The brute-force comparison is slow on a loaded CI runner.
    it("lists what a walk over every day lists", () => {
        fc.assert(
            fc.property(rule, (sample) => {
                const years = { daily: 1, weekly: 2, monthly: 4, yearly: 9 }[
                    sample.frequency as "daily"
                ];
                const end =
                    sample.start.getTime() + years * 366 * millisecondsPerDay;
                const listed = listRecurrenceOccurrences({
                    rule: sample,
                    start: sample.start,
                    end: new Date(end),
                    limit: 100_000,
                })?.map((date) => date.getTime());

                expect(listed).toEqual(walkDays({ rule: sample, end }));
            }),
            { numRuns: 250, seed: 20_261_212 },
        );
    }, 30_000);

    it("lists the same instants through a window that starts later", () => {
        fc.assert(
            fc.property(
                rule,
                fc.integer({ min: 0, max: 400 }),
                (sample, skip) => {
                    const end =
                        sample.start.getTime() + 4 * 366 * millisecondsPerDay;
                    const from =
                        sample.start.getTime() + skip * millisecondsPerDay;
                    const whole = walkDays({ rule: sample, end });
                    const listed = listRecurrenceOccurrences({
                        rule: sample,
                        start: new Date(from),
                        end: new Date(end),
                        limit: 100_000,
                    })?.map((date) => date.getTime());

                    expect(listed).toEqual(
                        whole.filter((instant) => instant >= from),
                    );
                },
            ),
            { numRuns: 150, seed: 20_261_213 },
        );
    }, 30_000);
});

describe("listRecurrenceOccurrences answers rules that cannot match without walking them", () => {
    const start = (text: string): Date => new Date(text);
    const now = "2026-12-12T00:00:00Z";
    const timed = <Result>(action: () => Result): Result => {
        const result = action();

        return result;
    };

    it.each([
        {
            scenario: "a set position that no period can reach",
            rule: {
                start: start("2026-09-24T08:47:57Z"),
                frequency: "daily" as const,
                bySecond: [32, 49],
                bySetPosition: [-4],
            },
        },
        {
            scenario: "an hour that a step of three hours never lands on",
            rule: {
                start: start("2026-01-01T00:05:03Z"),
                frequency: "hourly" as const,
                interval: 3,
                byHour: [22],
                byMinute: [51],
                byWeekday: [{ weekday: 3 as const }, { weekday: 7 as const }],
            },
        },
        {
            scenario: "minutes that a step of five minutes never lands on",
            rule: {
                start: start("2023-06-12T04:42:14Z"),
                frequency: "minutely" as const,
                interval: 5,
                byMonthDay: [6, 28],
                byHour: [4, 23],
                byMinute: [53, 28],
            },
        },
        {
            scenario: "the same minutes with a count",
            rule: {
                start: start("2023-06-12T04:42:14Z"),
                frequency: "minutely" as const,
                interval: 5,
                byMonthDay: [6, 28],
                byHour: [4, 23],
                byMinute: [53, 28],
                count: 15,
            },
        },
        {
            scenario: "a day that no month has",
            rule: {
                start: start("2026-01-01T00:00:00Z"),
                timeZone: "America/New_York",
                frequency: "secondly" as const,
                byMonth: [2],
                byMonthDay: [30],
            },
        },
    ])("finds nothing for $scenario, quickly", ({ rule }) => {
        timed(() => {
            expect(getNextRecurrenceOccurrence({ rule, now })).toBeUndefined();
            expect(
                getPreviousRecurrenceOccurrence({ rule, now }),
            ).toBeUndefined();
            expect(
                listRecurrenceOccurrences({
                    rule,
                    start: start("2026-12-12T00:00:00Z"),
                    end: start("2027-12-12T00:00:00Z"),
                    limit: 10,
                }),
            ).toEqual([]);
        });
    });

    it.each([1e7, 1e9, 1e12])(
        "counts a secondly rule with COUNT %d in closed form",
        (count) => {
            const rule = {
                start: start("2020-01-01T00:00:00Z"),
                frequency: "secondly" as const,
                count,
            };
            const last =
                Date.parse("2020-01-01T00:00:00Z") + (count - 1) * 1_000;
            const farFuture = last > Date.parse(now);
            timed(() => {
                expect(
                    getNextRecurrenceOccurrence({ rule, now })?.toISOString(),
                ).toBe(farFuture ? "2026-12-12T00:00:01.000Z" : undefined);
                expect(
                    getPreviousRecurrenceOccurrence({
                        rule,
                        now,
                    })?.toISOString(),
                ).toBe(
                    farFuture
                        ? "2026-12-11T23:59:59.000Z"
                        : new Date(last).toISOString(),
                );
                expect(
                    iso(
                        listRecurrenceOccurrences({
                            rule,
                            start: start("2026-12-12T00:00:00Z"),
                            end: start("2026-12-12T00:00:03Z"),
                        }),
                    ),
                ).toEqual(
                    farFuture
                        ? [
                              "2026-12-12T00:00:00.000Z",
                              "2026-12-12T00:00:01.000Z",
                              "2026-12-12T00:00:02.000Z",
                          ]
                        : [],
                );
            });
        },
    );

    it("counts whole days of a secondly rule that only keeps some months", () => {
        const rule = {
            start: start("2020-01-01T00:00:00Z"),
            timeZone: "America/New_York",
            frequency: "secondly" as const,
            count: 1e12,
            byMonth: [3],
        };
        timed(() => {
            expect(
                getNextRecurrenceOccurrence({ rule, now })?.toISOString(),
            ).toBe("2027-03-01T05:00:00.000Z");
            expect(
                getPreviousRecurrenceOccurrence({ rule, now })?.toISOString(),
            ).toBe("2026-04-01T03:59:59.000Z");
        });
    });

    it("still finds the matches of a sparse time of day", () => {
        const rule = {
            start: start("2026-01-01T00:05:03Z"),
            frequency: "hourly" as const,
            interval: 3,
            byHour: [21],
            byMinute: [51],
            byWeekday: [{ weekday: 3 as const }],
        };
        expect(
            iso(
                listRecurrenceOccurrences({
                    rule,
                    start: start("2026-01-01T00:00:00Z"),
                    end: start("2026-02-01T00:00:00Z"),
                }),
            ),
        ).toEqual([
            "2026-01-07T21:51:03.000Z",
            "2026-01-14T21:51:03.000Z",
            "2026-01-21T21:51:03.000Z",
            "2026-01-28T21:51:03.000Z",
        ]);
    });
});

describe("listRecurrenceOccurrences agrees with next and previous", () => {
    const zones = ["UTC", "America/New_York", "Australia/Lord_Howe"];
    const rule = fc
        .record({
            frequency: fc.constantFrom(
                "hourly" as const,
                "minutely" as const,
                "secondly" as const,
                "daily" as const,
            ),
            interval: fc.integer({ min: 1, max: 7 }),
            timeZone: fc.constantFrom(...zones),
            offset: fc.integer({ min: 0, max: 7_200_000 }),
            byHour: fc.option(
                fc.uniqueArray(fc.integer({ min: 0, max: 23 }), {
                    minLength: 1,
                    maxLength: 4,
                }),
                { nil: undefined },
            ),
            byMinute: fc.option(
                fc.uniqueArray(fc.integer({ min: 0, max: 59 }), {
                    minLength: 1,
                    maxLength: 4,
                }),
                { nil: undefined },
            ),
            count: fc.option(fc.integer({ min: 1, max: 400 }), {
                nil: undefined,
            }),
            probe: fc.integer({ min: 0, max: 86_400 }),
        })
        .map(({ offset, probe, ...fields }) => ({
            rule: {
                start: new Date(Date.UTC(2024, 9, 5, 12) + offset * 1_000),
                frequency: fields.frequency,
                interval: fields.interval,
                timeZone: fields.timeZone,
                ...(fields.byHour === undefined
                    ? {}
                    : { byHour: fields.byHour }),
                ...(fields.byMinute === undefined
                    ? {}
                    : { byMinute: fields.byMinute }),
                ...(fields.count === undefined ? {} : { count: fields.count }),
            } satisfies RecurrenceRuleType,
            probe,
        }));

    it("finds the neighbours of an instant among the listed occurrences", () => {
        fc.assert(
            fc.property(rule, ({ rule: sample, probe }) => {
                const span = {
                    daily: 5 * 86_400,
                    hourly: 86_400,
                    minutely: 7_200,
                    secondly: 90,
                }[sample.frequency];
                const now = sample.start.getTime() + probe * 1_000;
                const listed = (
                    listRecurrenceOccurrences({
                        rule: sample,
                        start: new Date(now - span * 1_000),
                        end: new Date(now + span * 1_000),
                        limit: 100_000,
                    }) ?? []
                ).map((date) => date.getTime());
                const after = listed.find((instant) => instant > now);
                const before = listed.filter((instant) => instant < now).at(-1);
                if (after !== undefined) {
                    expect(
                        getNextRecurrenceOccurrence({
                            rule: sample,
                            now,
                        })?.getTime(),
                    ).toBe(after);
                }

                if (before !== undefined) {
                    expect(
                        getPreviousRecurrenceOccurrence({
                            rule: sample,
                            now,
                        })?.getTime(),
                    ).toBe(before);
                }
            }),
            { numRuns: 200, seed: 20_261_214 },
        );
    });
});

/** A copy of a list whose second item is a hole, as in `[a, , c]`. */
function withHole<Item>(items: readonly Item[]): Item[] {
    const copy = [...items];
    delete copy[1];

    return copy;
}

describe("listRecurrenceOccurrences exact wall times, range ends, and milliseconds", () => {
    it("leaves out times that a half-hour clock change skips on Lord Howe", () => {
        for (const text of ["2024-10-05T02:15:00", "2024-10-05T02:00:00"]) {
            const minute = text.slice(14, 16);
            const found = iso(
                listRecurrenceOccurrences({
                    rule: {
                        start: new Date(`${text.replace("T02", "T02")}+10:30`),
                        timeZone: "Australia/Lord_Howe",
                        frequency: "daily",
                    },
                    start: new Date("2024-10-04T00:00:00Z"),
                    end: new Date("2024-10-08T00:00:00Z"),
                }),
            );
            const first = minute === "15" ? "15:45" : "15:30";
            expect(found).toEqual([
                `2024-10-04T${first}:00.000Z`,
                `2024-10-06T${minute === "15" ? "15:15" : "15:00"}:00.000Z`,
                `2024-10-07T${minute === "15" ? "15:15" : "15:00"}:00.000Z`,
            ]);
        }
    });

    it("keeps every instant of the Date range", () => {
        const minimum = -8_640_000_000_000_000;
        const maximum = 8_640_000_000_000_000;
        for (const timeZone of [
            undefined,
            "America/New_York",
            "Asia/Kolkata",
        ]) {
            const zone = timeZone === undefined ? {} : { timeZone };
            expect(
                listRecurrenceOccurrences({
                    rule: {
                        start: new Date(minimum),
                        ...zone,
                        frequency: "daily",
                    },
                    start: new Date(minimum),
                    end: new Date(minimum + 2 * 86_400_000),
                })?.map((date) => date.getTime()),
            ).toEqual([minimum, minimum + 86_400_000]);
            expect(
                listRecurrenceOccurrences({
                    rule: {
                        start: new Date(maximum - 3 * 86_400_000),
                        ...zone,
                        frequency: "daily",
                    },
                    start: new Date(maximum - 3 * 86_400_000),
                    end: new Date(maximum),
                })?.map((date) => date.getTime()),
            ).toEqual([
                maximum - 3 * 86_400_000,
                maximum - 2 * 86_400_000,
                maximum - 86_400_000,
            ]);
        }

        expect(
            getNextRecurrenceOccurrence({
                rule: {
                    start: new Date(maximum - 1_000),
                    frequency: "secondly",
                },
                now: maximum - 1_000,
            })?.getTime(),
        ).toBe(maximum);
        expect(
            getNextRecurrenceOccurrence({
                rule: {
                    start: new Date(maximum - 1_000),
                    frequency: "secondly",
                },
                now: maximum,
            }),
        ).toBeUndefined();
    });

    it("keeps the milliseconds of the start and compares extra dates exactly", () => {
        const rule = {
            start: new Date("2026-01-01T09:00:00.500Z"),
            frequency: "daily" as const,
            count: 3,
        };
        const list = (extra: Partial<RecurrenceRuleType> = {}): string[] =>
            iso(
                listRecurrenceOccurrences({
                    rule: { ...rule, ...extra },
                    start: new Date("2025-01-01T00:00:00Z"),
                    end: new Date("2027-01-01T00:00:00Z"),
                }),
            );
        expect(list()).toEqual([
            "2026-01-01T09:00:00.500Z",
            "2026-01-02T09:00:00.500Z",
            "2026-01-03T09:00:00.500Z",
        ]);
        expect(
            list({ excludedDates: [new Date("2026-01-02T09:00:00.500Z")] }),
        ).toHaveLength(2);
        expect(
            list({ excludedDates: [new Date("2026-01-02T09:00:00.000Z")] }),
        ).toHaveLength(3);
        expect(
            iso(
                listRecurrenceOccurrences({
                    rule: {
                        start: new Date("2026-01-01T09:30:00.250Z"),
                        frequency: "hourly",
                        count: 2,
                    },
                    start: new Date("2026-01-01T00:00:00Z"),
                    end: new Date("2026-01-02T00:00:00Z"),
                }),
            ),
        ).toEqual(["2026-01-01T09:30:00.250Z", "2026-01-01T10:30:00.250Z"]);
    });

    it("throws for a null limit instead of using the default", () => {
        expect(() =>
            listRecurrenceOccurrences({
                rule: { start: new Date(0), frequency: "daily" },
                start: new Date(0),
                end: new Date(1e9),
                limit: null as never,
            }),
        ).toThrow(
            'listRecurrenceOccurrences: expected "limit" to be a number, but received null.',
        );
    });

    it("returns undefined for lists with holes", () => {
        const base = { start: new Date(0), frequency: "daily" as const };
        const window = { start: new Date(0), end: new Date(1e9) };
        for (const junk of [
            { byHour: withHole([9, 10, 11]) },
            {
                additionalDates: withHole([
                    new Date(0),
                    new Date(4),
                    new Date(5),
                ]),
            },
            {
                excludedDates: withHole([
                    new Date(0),
                    new Date(4),
                    new Date(5),
                ]),
            },
            {
                byWeekday: withHole([
                    { weekday: 1 },
                    { weekday: 3 },
                    { weekday: 2 },
                ]),
            },
        ]) {
            expect(
                listRecurrenceOccurrences({
                    rule: { ...base, ...junk } as never,
                    ...window,
                }),
            ).toBeUndefined();
        }
    });
});

describe("listRecurrenceOccurrences counts sub-daily rules with time limits", () => {
    /** Visits every step from the start and keeps the ones the limits allow. */
    const enumerate = (rule: RecurrenceRuleType, horizon: number): number[] => {
        const unit = { hourly: 3_600_000, minutely: 60_000, secondly: 1_000 }[
            rule.frequency as "hourly"
        ];
        const step = unit * (rule.interval ?? 1);
        const zone = rule.timeZone ?? "UTC";
        const found: number[] = [];
        for (
            let time = rule.start.getTime();
            time < horizon + unit;
            time += step
        ) {
            const parts = readDateParts({
                epochMilliseconds: time,
                timeZone: zone,
            });
            const passes =
                (rule.byHour?.includes(parts.hour) ?? true) &&
                (rule.frequency === "hourly" ||
                    (rule.byMinute?.includes(parts.minute) ?? true)) &&
                (rule.frequency !== "secondly" ||
                    (rule.bySecond?.includes(parts.second) ?? true));
            if (!passes) continue;

            const minutes =
                rule.frequency === "hourly"
                    ? (rule.byMinute ?? [parts.minute])
                    : [parts.minute];
            const seconds =
                rule.frequency === "secondly"
                    ? [parts.second]
                    : (rule.bySecond ?? [parts.second]);
            const candidates = new Set<number>();
            for (const minute of minutes) {
                for (const second of seconds) {
                    candidates.add(
                        time +
                            (minute - parts.minute) * 60_000 +
                            (second - parts.second) * 1_000,
                    );
                }
            }

            found.push(
                ...[...candidates]
                    .sort((first, second) => first - second)
                    .filter((candidate) => candidate >= rule.start.getTime()),
            );
        }

        return found
            .slice(0, rule.count ?? found.length)
            .filter((instant) => instant < horizon);
    };
    const hours = fc.option(
        fc.uniqueArray(fc.integer({ min: 0, max: 23 }), {
            minLength: 1,
            maxLength: 4,
        }),
        { nil: undefined },
    );
    const minutesOrSeconds = fc.option(
        fc.uniqueArray(fc.integer({ min: 0, max: 59 }), {
            minLength: 1,
            maxLength: 4,
        }),
        { nil: undefined },
    );
    const sample = fc.record({
        frequency: fc.constantFrom(
            "hourly" as const,
            "minutely" as const,
            "secondly" as const,
        ),
        interval: fc.integer({ min: 1, max: 9 }),
        timeZone: fc.constantFrom(
            "UTC",
            "America/New_York",
            "Australia/Lord_Howe",
        ),
        offset: fc.integer({ min: 0, max: 3_000_000 }),
        byHour: hours,
        byMinute: minutesOrSeconds,
        bySecond: minutesOrSeconds,
        count: fc.option(fc.integer({ min: 1, max: 5_000 }), {
            nil: undefined,
        }),
        skip: fc.integer({ min: 0, max: 100 }),
    });

    // The brute-force comparison is slow on a loaded CI runner.
    it("lists what visiting every step lists, for a window anywhere", () => {
        fc.assert(
            fc.property(
                sample,
                ({
                    skip,
                    offset,
                    count,
                    byHour,
                    byMinute,
                    bySecond,
                    ...rest
                }) => {
                    const horizon = {
                        hourly: 10 * 86_400_000,
                        minutely: 2 * 86_400_000,
                        secondly: 6 * 3_600_000,
                    }[rest.frequency];
                    const base = Date.UTC(2024, 9, 5, 12) + offset * 1_000;
                    const rule: RecurrenceRuleType = {
                        start: new Date(base),
                        ...rest,
                        ...(byHour === undefined ? {} : { byHour }),
                        ...(byMinute === undefined ? {} : { byMinute }),
                        ...(bySecond === undefined ||
                        rest.frequency === "hourly"
                            ? {}
                            : { bySecond }),
                        ...(count === undefined ? {} : { count }),
                    };
                    const from = base + (horizon * skip) / 100;
                    const expected = enumerate(rule, base + horizon).filter(
                        (instant) => instant >= from,
                    );
                    const listed = listRecurrenceOccurrences({
                        rule,
                        start: new Date(from),
                        end: new Date(base + horizon),
                        limit: 1_000_000,
                    })?.map((date) => date.getTime());

                    expect(listed).toEqual(expected);
                },
            ),
            { numRuns: 50, seed: 20_261_215 },
        );
    }, 30_000);
});

describe("listRecurrenceOccurrences counts a COUNT rule with time limits by whole days", () => {
    const now = "2030-06-01T00:00:00Z";
    const around = (
        rule: RecurrenceRuleType,
    ): {
        next: string | undefined;
        previous: string | undefined;
        listed: string[];
    } => ({
        next: getNextRecurrenceOccurrence({ rule, now })?.toISOString(),
        previous: getPreviousRecurrenceOccurrence({ rule, now })?.toISOString(),
        listed: iso(
            listRecurrenceOccurrences({
                rule,
                start: new Date("2030-06-01T00:00:00Z"),
                end: new Date("2030-06-01T09:00:03Z"),
            }),
        ),
    });

    it("finds where a count of one million seconds in hour nine ended", () => {
        expect(
            around({
                start: new Date("2026-01-01T00:00:00Z"),
                frequency: "secondly",
                count: 1e6,
                byHour: [9],
            }),
        ).toEqual({
            next: undefined,
            previous: "2026-10-05T09:46:39.000Z",
            listed: [],
        });
    }, 30_000);

    it("keeps counting when the count is a billion", () => {
        expect(
            around({
                start: new Date("2026-01-01T00:00:00Z"),
                frequency: "secondly",
                count: 1e9,
                byHour: [9],
            }),
        ).toEqual({
            next: "2030-06-01T09:00:00.000Z",
            previous: "2030-05-31T09:59:59.000Z",
            listed: [
                "2030-06-01T09:00:00.000Z",
                "2030-06-01T09:00:01.000Z",
                "2030-06-01T09:00:02.000Z",
            ],
        });
    });

    // Reading a million steps first is slow on a loaded CI runner.
    it("throws when a set position makes the count need more than a million steps", () => {
        const rule = {
            start: new Date("2026-01-01T00:00:00Z"),
            frequency: "secondly" as const,
            count: 1e9,
            byHour: [9],
            bySetPosition: [1],
        };
        expect(() => getNextRecurrenceOccurrence({ rule, now })).toThrow(
            RangeError,
        );
    }, 30_000);

    it("counts in a zone with daylight saving", () => {
        expect(
            around({
                start: new Date("2020-01-01T00:00:00Z"),
                timeZone: "America/New_York",
                frequency: "minutely",
                interval: 7,
                byHour: [2],
                count: 5e5,
            }),
        ).toEqual({
            next: "2030-06-01T06:03:00.000Z",
            previous: "2030-05-31T06:57:00.000Z",
            listed: [3, 10, 17, 24, 31, 38, 45, 52, 59].map(
                (minute) =>
                    `2030-06-01T06:${String(minute).padStart(2, "0")}:00.000Z`,
            ),
        });
    });
});

describe("listRecurrenceOccurrences stays fast with the day clock", () => {
    const hour = (count: number): number[] =>
        Array.from({ length: count }, (_, value) => value);

    it("rules out a minutely rule whose minutes a step never lands on in zones with old offsets", () => {
        for (const timeZone of ["Asia/Kolkata", "Asia/Gaza", "Pacific/Apia"]) {
            const rule = {
                start: new Date("1995-07-10T00:25:00Z"),
                frequency: "minutely" as const,
                interval: 2,
                byMinute: [8],
                timeZone,
            };
            expect(
                getNextRecurrenceOccurrence({
                    rule,
                    now: new Date("1995-07-10T00:07:00Z"),
                }),
            ).toBeUndefined();
            expect(
                getPreviousRecurrenceOccurrence({
                    rule,
                    now: new Date("2010-07-10T00:07:00Z"),
                }),
            ).toBeUndefined();
        }
    });

    it("reaches a window centuries after the start of a COUNT rule", () => {
        const rule = {
            start: new Date("2024-03-01T00:00:00Z"),
            frequency: "daily" as const,
            count: 1e15,
        };
        for (const year of [3024]) {
            expect(
                iso(
                    listRecurrenceOccurrences({
                        rule,
                        start: new Date(`${year}-01-01T00:00:00Z`),
                        end: new Date(`${year}-01-03T00:00:00Z`),
                    }),
                ),
            ).toEqual([
                `${year}-01-01T00:00:00.000Z`,
                `${year}-01-02T00:00:00.000Z`,
            ]);
        }
    });

    it("finds the first of every second of the day without building them all", () => {
        const rule = {
            start: new Date("2024-03-01T00:00:00Z"),
            frequency: "daily" as const,
            byHour: hour(24),
            byMinute: hour(60),
            bySecond: hour(60),
        };
        expect(
            getNextRecurrenceOccurrence({
                rule,
                now: new Date("2030-01-01T00:00:00Z"),
            })?.toISOString(),
        ).toBe("2030-01-01T00:00:01.000Z");
        expect(
            getPreviousRecurrenceOccurrence({
                rule,
                now: new Date("2030-01-01T00:00:00Z"),
            })?.toISOString(),
        ).toBe("2029-12-31T23:59:59.000Z");
        expect(
            getNextRecurrenceOccurrence({
                rule: { ...rule, frequency: "yearly" as const },
                now: new Date("2030-01-01T00:00:00Z"),
            })?.toISOString(),
        ).toBe("2030-03-01T00:00:00.000Z");
    }, 30_000);
});

describe("listRecurrenceOccurrences search reach, week numbers, and repeated starts", () => {
    const now = new Date("2026-01-01T00:00:00Z");

    it("finds what list finds, however far the interval or the start reaches", () => {
        expect(
            getNextRecurrenceOccurrence({
                rule: {
                    start: new Date("2020-01-01T00:00:00Z"),
                    frequency: "yearly",
                    interval: 500,
                },
                now,
            })?.toISOString(),
        ).toBe("2520-01-01T00:00:00.000Z");
        expect(
            getPreviousRecurrenceOccurrence({
                rule: {
                    start: new Date("2020-01-01T00:00:00Z"),
                    frequency: "yearly",
                    interval: 500,
                },
                now: new Date("2600-01-01T00:00:00Z"),
            })?.toISOString(),
        ).toBe("2520-01-01T00:00:00.000Z");
        expect(
            getNextRecurrenceOccurrence({
                rule: {
                    start: new Date("2600-01-01T00:00:00Z"),
                    frequency: "daily",
                },
                now,
            })?.toISOString(),
        ).toBe("2600-01-01T00:00:00.000Z");
        expect(
            getPreviousRecurrenceOccurrence({
                rule: {
                    start: new Date("2024-01-01T00:00:00Z"),
                    frequency: "daily",
                    until: new Date("2030-01-01T00:00:00Z"),
                },
                now: new Date("2500-01-01T00:00:00Z"),
            })?.toISOString(),
        ).toBe("2030-01-01T00:00:00.000Z");
    });

    it("finds an extra date that comes after UNTIL when looking back", () => {
        expect(
            getPreviousRecurrenceOccurrence({
                rule: {
                    start: new Date("2024-01-01T00:00:00Z"),
                    frequency: "daily",
                    until: new Date("2024-02-01T00:00:00Z"),
                    additionalDates: [new Date("2025-05-05T00:00:00Z")],
                },
                now,
            })?.toISOString(),
        ).toBe("2025-05-05T00:00:00.000Z");
    });

    it("throws for a limit above ten million", () => {
        expect(() =>
            listRecurrenceOccurrences({
                rule: {
                    start: new Date("2024-03-01T00:00:00Z"),
                    frequency: "secondly",
                },
                start: new Date("2024-03-02T00:00:00Z"),
                end: new Date("2025-03-03T00:00:00Z"),
                limit: 1e9,
            }),
        ).toThrow(
            'listRecurrenceOccurrences: expected "limit" to be an integer from 1 to 10000000, but received 1000000000.',
        );
    });

    it("lets a day of the month name the day of a week-number rule", () => {
        expect(
            iso(
                listRecurrenceOccurrences({
                    rule: {
                        start: new Date("2016-11-06T20:28:00Z"),
                        frequency: "yearly",
                        byWeekNumber: [36, 9, 19],
                        byMonthDay: [-31, 30],
                        until: new Date("2022-09-01T00:00:00Z"),
                    },
                    start: new Date("2016-01-01T00:00:00Z"),
                    end: new Date("2023-01-01T00:00:00Z"),
                }),
            ),
        ).toEqual(
            [2017, 2018, 2019, 2020, 2021, 2022].map(
                (year) => `${year}-03-01T20:28:00.000Z`,
            ),
        );
    });

    it("lists a start in the later pass of a repeated hour as the first occurrence", () => {
        expect(
            iso(
                listRecurrenceOccurrences({
                    rule: {
                        start: new Date("2024-11-03T06:30:00Z"),
                        frequency: "daily",
                        timeZone: "America/New_York",
                        count: 3,
                    },
                    start: new Date("2024-11-01T00:00:00Z"),
                    end: new Date("2024-12-01T00:00:00Z"),
                }),
            ),
        ).toEqual([
            "2024-11-03T06:30:00.000Z",
            "2024-11-04T06:30:00.000Z",
            "2024-11-05T06:30:00.000Z",
        ]);
    });
});

describe("listRecurrenceOccurrences reads only the days it needs", () => {
    const range = (size: number): number[] =>
        Array.from({ length: size }, (_, value) => value);

    it("looks back from the last day of a rule that holds every second of every day", () => {
        const rule = {
            start: new Date("2024-03-01T00:00:00Z"),
            frequency: "yearly" as const,
            byYearDay: range(366).map((value) => value + 1),
            byHour: range(24),
            byMinute: range(60),
            bySecond: range(60),
        };
        expect(
            getPreviousRecurrenceOccurrence({
                rule,
                now: new Date("2030-01-01T00:00:00Z"),
            })?.toISOString(),
        ).toBe("2029-12-31T23:59:59.000Z");
        expect(
            getNextRecurrenceOccurrence({
                rule,
                now: new Date("2024-01-01T00:00:00Z"),
            })?.toISOString(),
        ).toBe("2024-03-01T00:00:00.000Z");
    }, 30_000);

    it("counts a daily COUNT rule in a fixed-offset zone without reading its days", () => {
        const rule = {
            start: new Date("2024-03-01T00:00:00Z"),
            frequency: "daily" as const,
            count: Number.MAX_SAFE_INTEGER,
        };
        expect(
            iso(
                listRecurrenceOccurrences({
                    rule,
                    start: new Date("9000-01-01T00:00:00Z"),
                    end: new Date("9000-01-03T00:00:00Z"),
                }),
            ),
        ).toEqual(["9000-01-01T00:00:00.000Z", "9000-01-02T00:00:00.000Z"]);
        expect(
            iso(
                listRecurrenceOccurrences({
                    rule: {
                        ...rule,
                        frequency: "weekly",
                        byWeekday: [{ weekday: 1 }, { weekday: 4 }],
                    },
                    start: new Date("9000-01-01T00:00:00Z"),
                    end: new Date("9000-01-15T00:00:00Z"),
                }),
            ),
        ).toEqual([
            "9000-01-02T00:00:00.000Z",
            "9000-01-06T00:00:00.000Z",
            "9000-01-09T00:00:00.000Z",
            "9000-01-13T00:00:00.000Z",
        ]);
    });

    it("counts what is skipped before the window when COUNT ends inside it", () => {
        expect(
            iso(
                listRecurrenceOccurrences({
                    rule: {
                        start: new Date("2022-01-01T00:00:00Z"),
                        frequency: "daily",
                        count: 2,
                    },
                    start: new Date("2022-01-04T00:00:00Z"),
                    end: new Date("2022-02-01T00:00:00Z"),
                }),
            ),
        ).toEqual([]);
        expect(
            iso(
                listRecurrenceOccurrences({
                    rule: {
                        start: new Date("2022-01-01T00:00:00Z"),
                        frequency: "daily",
                        byHour: [0, 6, 12],
                        count: 5,
                    },
                    start: new Date("2022-01-02T00:00:00Z"),
                    end: new Date("2022-02-01T00:00:00Z"),
                }),
            ),
        ).toEqual(["2022-01-02T00:00:00.000Z", "2022-01-02T06:00:00.000Z"]);
    });

    it.each(["UTC", "+05:30", "America/New_York"])(
        "counts only the weekdays a daily rule keeps before a far window in %s",
        (timeZone) => {
            const rule = {
                start: new Date("2024-01-01T09:00:00Z"),
                frequency: "daily",
                interval: 2,
                byWeekday: [{ weekday: 1 }, { weekday: 5 }],
                count: 300,
                timeZone,
            } as const;
            const end = new Date("2027-01-01T00:00:00Z");
            const start = new Date("2025-06-01T00:00:00Z");
            const far = listRecurrenceOccurrences({ rule, start, end });

            // Every 14 days hold one Monday and one Friday of the rule.
            expect(far).toHaveLength(83);
            expect(far).toEqual(
                listRecurrenceOccurrences({
                    rule,
                    start: rule.start,
                    end,
                })?.filter((date) => date >= start),
            );
        },
    );
});

describe("set positions at every frequency", () => {
    const start = new Date("2026-01-01T09:00:00Z");
    const list = (
        rule: Omit<RecurrenceRuleType, "start">,
        end: string,
    ): string[] | undefined =>
        listRecurrenceOccurrences({
            rule: { start, timeZone: "UTC", ...rule },
            start,
            end,
        })?.map((date) => date.toISOString().slice(5, 19));

    it.each<[Omit<RecurrenceRuleType, "start">, string, string[]]>([
        [
            {
                frequency: "weekly",
                byWeekday: [{ weekday: 1 }, { weekday: 3 }, { weekday: 5 }],
                bySetPosition: [-1],
            },
            "2026-01-11T00:00:00Z",
            ["01-02T09:00:00", "01-09T09:00:00"],
        ],
        [
            { frequency: "weekly", byHour: [9, 17], bySetPosition: [2] },
            "2026-01-11T00:00:00Z",
            ["01-01T17:00:00", "01-08T17:00:00"],
        ],
        [
            {
                frequency: "hourly",
                byMinute: [0, 20, 40],
                bySetPosition: [-1],
            },
            "2026-01-01T11:00:00Z",
            ["01-01T09:40:00", "01-01T10:40:00"],
        ],
        [
            { frequency: "hourly", bySecond: [0, 30], bySetPosition: [2] },
            "2026-01-01T11:00:00Z",
            ["01-01T09:00:30", "01-01T10:00:30"],
        ],
        [
            {
                frequency: "minutely",
                bySecond: [0, 15, 30],
                bySetPosition: [2],
            },
            "2026-01-01T09:02:00Z",
            ["01-01T09:00:15", "01-01T09:01:15"],
        ],
        [
            { frequency: "minutely", byHour: [9], bySetPosition: [1] },
            "2026-01-01T09:02:00Z",
            ["01-01T09:00:00", "01-01T09:01:00"],
        ],
        [
            { frequency: "secondly", byHour: [9], bySetPosition: [1] },
            "2026-01-01T09:00:02Z",
            ["01-01T09:00:00", "01-01T09:00:01"],
        ],
        [
            { frequency: "secondly", byHour: [9], bySetPosition: [2] },
            "2026-01-01T09:00:02Z",
            [],
        ],
    ])("picks from %j", (rule, end, expected) => {
        expect(list(rule, end)).toEqual(expected);
    });

    it("throws when one period holds too many times to pick from", () => {
        const through = (last: number, first = 0): number[] =>
            Array.from(
                { length: last - first + 1 },
                (_, index) => first + index,
            );

        expect(() =>
            list(
                {
                    frequency: "yearly",
                    byYearDay: through(366, 1),
                    byHour: through(23),
                    byMinute: through(59),
                    bySecond: through(59),
                    bySetPosition: [1],
                },
                "2027-01-01T00:00:00Z",
            ),
        ).toThrow("small enough to pick set positions from");
    });

    it("keeps an hourly rule on its day of the year", () => {
        const days = list(
            { frequency: "hourly", byYearDay: [3] },
            "2026-12-31T00:00:00Z",
        );

        expect(days).toHaveLength(24);
        expect(days?.[0]).toBe("01-03T00:00:00");
        expect(days?.[23]).toBe("01-03T23:00:00");
    });
});
