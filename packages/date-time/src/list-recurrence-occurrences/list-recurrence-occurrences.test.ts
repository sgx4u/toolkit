import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { listRecurrenceOccurrences } from "../recurrence.js";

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

    it("lands on leap day and the last day of a short month", () => {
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
        ).toEqual([
            "2024-02-29T00:00:00.000Z",
            "2025-02-28T00:00:00.000Z",
            "2026-02-28T00:00:00.000Z",
            "2027-02-28T00:00:00.000Z",
            "2028-02-29T00:00:00.000Z",
        ]);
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
        ).toEqual([
            "2026-11-26T09:00:00.000Z",
            "2026-11-28T09:00:00.000Z",
            "2026-11-29T09:00:00.000Z",
        ]);
    });

    it("throws when the interval, limit, or zone is invalid", () => {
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
        expect(() =>
            listRecurrenceOccurrences({
                rule: rule,
                start: new Date("2026-12-01T00:00:00Z"),
                end: new Date("2026-11-01T00:00:00Z"),
            }),
        ).toThrow(RangeError);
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
                        frequency: "daily",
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
    ])("produces nothing for $scenario", ({ byHour }) => {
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
        ).toEqual([]);
    });

    it("resolves positive, negative, and unmatched week numbers", () => {
        expect(
            iso(
                listRecurrenceOccurrences({
                    rule: {
                        start: new Date("2026-01-05T09:00:00Z"),
                        frequency: "yearly",
                        byWeekNumber: [20, 60, -1],
                        count: 4,
                    },
                    ...wholeYear,
                }),
            ),
        ).toEqual([
            "2026-05-11T09:00:00.000Z",
            "2026-12-28T09:00:00.000Z",
            "2027-05-18T09:00:00.000Z",
            "2027-12-28T09:00:00.000Z",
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
        ).toEqual(["2026-01-01T09:00:00.000Z", "2026-01-02T09:00:00.000Z"]);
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
                        byYearDay: [0, 100, 200, 367, -367],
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

    it("filters a daily rule by a negative year day", () => {
        expect(
            iso(
                listRecurrenceOccurrences({
                    rule: {
                        start: new Date("2026-12-30T00:00:00Z"),
                        frequency: "daily",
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
                if (dates.length !== 1) return false;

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
        expect(dates[0]?.toISOString()).toBe("2026-04-10T00:00:00.000Z");
        expect(dates[199]?.toISOString()).toBe("2225-04-10T00:00:00.000Z");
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
