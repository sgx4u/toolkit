import { describe, expect, it } from "vitest";
import { getHoliday } from "./get-holiday.js";
import type { HolidayRuleType } from "../types/holiday.type.js";

const independenceDay = [
    {
        name: "Independence Day",
        date: { kind: "fixed" as const, month: 7, day: 4 },
        observed: "nearest-weekday" as const,
    },
];

describe("getHoliday", () => {
    it("matches the original date and, by default, the observed substitute", () => {
        expect(
            getHoliday({
                date: "2020-07-04T00:00:00Z",
                rules: independenceDay,
                timeZone: "UTC",
            })?.name,
        ).toBe("Independence Day");
        expect(
            getHoliday({
                date: "2020-07-03T00:00:00Z",
                rules: independenceDay,
                timeZone: "UTC",
            }),
        ).toMatchObject({
            name: "Independence Day",
            type: "public",
            date: { year: 2020, month: 7, day: 4 },
            observedDate: { year: 2020, month: 7, day: 3 },
        });
        expect(
            getHoliday({
                date: "2020-07-03T00:00:00Z",
                rules: independenceDay,
                timeZone: "UTC",
                matchObservedDate: false,
            }),
        ).toBeUndefined();
        expect(
            getHoliday({
                date: "2020-07-05T00:00:00Z",
                rules: independenceDay,
                timeZone: "UTC",
            }),
        ).toBeUndefined();
        expect(
            getHoliday({
                date: "2026-04-03T00:00:00Z",
                rules: [
                    {
                        name: "Good Friday",
                        date: { kind: "easter-offset", days: -2 },
                    },
                ],
                timeZone: "UTC",
            })?.name,
        ).toBe("Good Friday");
    });

    it("matches a leap day and the New Year on either side of midnight", () => {
        expect(
            getHoliday({
                date: "2024-02-29T00:00:00Z",
                rules: [
                    {
                        name: "Leap Day",
                        date: { kind: "fixed", month: 2, day: 29 },
                    },
                ],
                timeZone: "UTC",
            })?.name,
        ).toBe("Leap Day");
        const newYear = [
            {
                name: "New Year",
                date: { kind: "fixed" as const, month: 1, day: 1 },
            },
        ];
        expect(
            getHoliday({
                date: "2019-12-31T00:00:00Z",
                rules: newYear,
                timeZone: "UTC",
            }),
        ).toBeUndefined();
        expect(
            getHoliday({
                date: "2020-01-01T00:00:00Z",
                rules: newYear,
                timeZone: "UTC",
            })?.name,
        ).toBe("New Year");
    });

    it("uses the calendar day in New York and Kolkata", () => {
        expect(
            getHoliday({
                date: "2020-07-04T03:30:00Z",
                rules: independenceDay,
                timeZone: "America/New_York",
            })?.name,
        ).toBe("Independence Day");
        expect(
            getHoliday({
                date: "2020-07-04T03:30:00Z",
                rules: independenceDay,
                timeZone: "America/New_York",
                matchObservedDate: false,
            }),
        ).toBeUndefined();
        expect(
            getHoliday({
                date: "2020-07-03T18:30:00Z",
                rules: independenceDay,
                timeZone: "Asia/Kolkata",
            })?.date,
        ).toEqual({ year: 2020, month: 7, day: 4 });
        expect(
            getHoliday({
                date: "2020-07-03T18:29:00Z",
                rules: independenceDay,
                timeZone: "Asia/Kolkata",
            })?.observedDate,
        ).toEqual({ year: 2020, month: 7, day: 3 });
    });

    it("returns undefined when the date is not real or the rules cannot be used", () => {
        expect(
            getHoliday({ date: "nope", rules: independenceDay }),
        ).toBeUndefined();
        expect(
            getHoliday({
                date: "2026-01-01",
                rules: [
                    {
                        name: "x",
                        date: { kind: "fixed", month: 2, day: 30 },
                    },
                ],
                timeZone: "UTC",
            }),
        ).toBeUndefined();
        expect(
            getHoliday({
                date: "2020-07-04T00:00:00Z",
                rules: independenceDay,
                timeZone: "Mars/Base",
            }),
        ).toBeUndefined();
    });

    it("finds 2021-12-31 for New Year's Day 2022", () => {
        const newYear = [
            {
                name: "New Year's Day",
                date: { kind: "fixed" as const, month: 1, day: 1 },
                observed: "nearest-weekday" as const,
            },
        ];
        expect(
            getHoliday({
                date: "2021-12-31",
                rules: newYear,
                timeZone: "UTC",
            }),
        ).toMatchObject({
            name: "New Year's Day",
            date: { year: 2022, month: 1, day: 1 },
            observedDate: { year: 2021, month: 12, day: 31 },
        });
        expect(
            getHoliday({
                date: "2021-12-31",
                rules: newYear,
                timeZone: "UTC",
                matchObservedDate: false,
            }),
        ).toBeUndefined();
    });

    it("finds a next-weekday substitute that falls in the next year", () => {
        expect(
            getHoliday({
                date: "2023-01-02",
                rules: [
                    {
                        name: "New Year's Eve",
                        date: { kind: "fixed", month: 12, day: 31 },
                        observed: "next-weekday",
                    },
                ],
                timeZone: "UTC",
            })?.name,
        ).toBe("New Year's Eve");
    });

    it("skips 29 February in a year that has none", () => {
        const leapDay = [
            {
                name: "Leap",
                date: { kind: "fixed" as const, month: 2, day: 29 },
            },
        ];

        expect(
            getHoliday({ date: "2023-03-01", rules: leapDay, timeZone: "UTC" }),
        ).toBeUndefined();
        expect(
            getHoliday({ date: "2024-02-29", rules: leapDay, timeZone: "UTC" })
                ?.name,
        ).toBe("Leap");
    });

    it.each(["hebrew", "islamic-umalqura", "chinese"])(
        "does not throw for the last and first instant of the Date range in the %s calendar",
        (calendar) => {
            const rules = [
                {
                    name: "Day",
                    date: { kind: "intl-calendar", calendar, month: 1, day: 1 },
                },
            ] as const;

            expect(() =>
                getHoliday({ date: new Date(8.64e15), rules }),
            ).not.toThrow();
            expect(() =>
                getHoliday({ date: new Date(-8.64e15), rules }),
            ).not.toThrow();
        },
    );

    it("does not change a frozen Date", () => {
        const date = Object.freeze(new Date("2020-07-03T00:00:00Z"));
        const time = date.getTime();

        expect(
            getHoliday({
                date,
                rules: independenceDay,
                timeZone: "UTC",
            })?.name,
        ).toBe("Independence Day");
        expect(date.getTime()).toBe(time);
    });
});

describe("getHoliday on a day with several holidays", () => {
    // 1 January 2022 is a Saturday, observed on 31 December 2021.
    const rules: HolidayRuleType[] = [
        {
            name: "New Year's Eve",
            type: "observance",
            date: { kind: "fixed", month: 12, day: 31 },
        },
        {
            name: "New Year's Day",
            date: { kind: "fixed", month: 1, day: 1 },
            observed: "nearest-weekday",
        },
    ];

    it("returns the public holiday before the observance, also from another year", () => {
        expect(
            getHoliday({ date: "2021-12-31", rules, timeZone: "UTC" })?.name,
        ).toBe("New Year's Day");
        expect(
            getHoliday({
                date: "2021-12-31",
                rules,
                timeZone: "UTC",
                matchObservedDate: false,
            })?.name,
        ).toBe("New Year's Eve");
    });
});

describe("getHoliday substitute pushed into the new year", () => {
    it("names the holiday that moved past the earlier year's holiday", () => {
        const rules = [
            {
                name: "New Year's Eve",
                date: { kind: "fixed", month: 12, day: 31 },
                observed: "nearest-weekday",
            },
            {
                name: "New Year's Day",
                date: { kind: "fixed", month: 1, day: 1 },
                observed: "nearest-weekday",
            },
        ] as const;

        expect(
            getHoliday({ date: "2028-01-03", rules, timeZone: "UTC" })?.name,
        ).toBe("New Year's Day");
        expect(
            getHoliday({ date: "2027-12-31", rules, timeZone: "UTC" })?.name,
        ).toBe("New Year's Eve");
    });
});

describe("getHoliday with a rule whose own date is in another year", () => {
    it.each([true, false])(
        "finds the date when matchObservedDate is %s",
        (matchObservedDate) => {
            expect(
                getHoliday({
                    date: "2027-01-04",
                    rules: [
                        {
                            name: "Winter Monday",
                            date: {
                                kind: "weekday-on-or-after",
                                month: 12,
                                day: 29,
                                weekday: 1,
                            },
                        },
                    ],
                    timeZone: "UTC",
                    matchObservedDate,
                })?.date,
            ).toEqual({ year: 2027, month: 1, day: 4 });
            expect(
                getHoliday({
                    date: "2025-12-06",
                    rules: [
                        {
                            name: "Before Easter",
                            date: { kind: "easter-offset", days: -120 },
                        },
                    ],
                    timeZone: "UTC",
                    matchObservedDate,
                })?.name,
            ).toBe("Before Easter");
        },
    );
});
