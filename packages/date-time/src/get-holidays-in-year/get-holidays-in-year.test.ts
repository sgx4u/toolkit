import { describe, expect, it } from "vitest";
import { getHolidaysInYear } from "./get-holidays-in-year.js";
import type {
    HolidayCategoryType,
    HolidayRuleType,
} from "../types/holiday.type.js";

describe("getHolidaysInYear", () => {
    it("expands a fixed rule and sorts by observed date", () => {
        expect(
            getHolidaysInYear({
                year: 2026,
                rules: [
                    {
                        name: "Christmas",
                        date: { kind: "fixed", month: 12, day: 25 },
                    },
                ],
            }),
        ).toEqual([
            {
                name: "Christmas",
                type: "public",
                date: { year: 2026, month: 12, day: 25 },
                observedDate: { year: 2026, month: 12, day: 25 },
            },
        ]);
        expect(
            getHolidaysInYear({
                year: 2026,
                rules: [
                    {
                        name: "Christmas",
                        date: { kind: "fixed", month: 12, day: 25 },
                    },
                    {
                        name: "New Year",
                        date: { kind: "fixed", month: 1, day: 1 },
                    },
                ],
            })?.map((holiday) => holiday.name),
        ).toEqual(["New Year", "Christmas"]);
        expect(
            getHolidaysInYear({
                year: 2026,
                rules: [
                    {
                        name: "Good Friday",
                        date: { kind: "easter-offset", days: -2 },
                    },
                ],
            })?.[0]?.date,
        ).toEqual({ year: 2026, month: 4, day: 3 });
    });

    it("returns undefined when the year is not an integer in the Date range", () => {
        expect(
            getHolidaysInYear({
                year: 2026.5,
                rules: [
                    {
                        name: "Christmas",
                        date: { kind: "fixed", month: 12, day: 25 },
                    },
                ],
            }),
        ).toBeUndefined();
        expect(
            getHolidaysInYear({
                year: 275_761,
                rules: [],
            }),
        ).toBeUndefined();
    });

    it("returns an empty list for a year-table rule without that year", () => {
        expect(
            getHolidaysInYear({
                year: 2024,
                rules: [
                    {
                        name: "Diwali",
                        date: {
                            kind: "year-table",
                            dates: {
                                2025: { year: 2025, month: 10, day: 20 },
                            },
                        },
                    },
                ],
            }),
        ).toEqual([]);
    });

    it("skips a rule that is inactive outside its years", () => {
        const rules = [
            {
                name: "Limited",
                date: { kind: "fixed" as const, month: 7, day: 1 },
                activeFromYear: 2020,
                activeUntilYear: 2030,
            },
        ];
        expect(getHolidaysInYear({ year: 2019, rules })).toEqual([]);
        expect(getHolidaysInYear({ year: 2031, rules })).toEqual([]);
        expect(
            getHolidaysInYear({ year: 2025, rules })?.map(
                (holiday) => holiday.name,
            ),
        ).toEqual(["Limited"]);
    });

    it("orders holidays on the same date by name", () => {
        expect(
            getHolidaysInYear({
                year: 2026,
                rules: [
                    { name: "Beta", date: { kind: "fixed", month: 7, day: 1 } },
                    {
                        name: "Alpha",
                        date: { kind: "fixed", month: 7, day: 1 },
                    },
                ],
            })?.map((holiday) => holiday.name),
        ).toEqual(["Alpha", "Beta"]);
    });

    it("returns undefined for a rule that cannot be used", () => {
        expect(
            getHolidaysInYear({
                year: 2026,
                rules: [
                    {
                        name: "Broken",
                        date: { kind: "fixed", month: 2, day: 30 },
                    },
                ],
            }),
        ).toBeUndefined();
    });

    it("returns new date objects", () => {
        const holidays = getHolidaysInYear({
            year: 2026,
            rules: [
                {
                    name: "Christmas",
                    date: { kind: "fixed", month: 12, day: 25 },
                },
            ],
        });
        const first = holidays?.[0];

        expect(first?.date).not.toBe(first?.observedDate);
    });
});

describe("getHolidaysInYear with the first weekday from a day", () => {
    const days = (month: number, day: number, year: number) =>
        getHolidaysInYear({
            year,
            rules: [
                {
                    name: "Day",
                    date: {
                        kind: "weekday-on-or-after",
                        month,
                        day,
                        weekday: 6,
                    },
                },
            ],
        })?.map(({ date }) => `${date.month}-${date.day}`);

    it("takes the day itself, or a later one that may be in the next month", () => {
        expect(days(6, 20, 2026)).toEqual(["6-20"]);
        expect(days(6, 20, 2027)).toEqual(["6-26"]);
        expect(days(10, 31, 2026)).toEqual(["10-31"]);
        expect(days(10, 31, 2027)).toEqual(["11-6"]);
    });

    it("gives nothing for 29 February outside a leap year", () => {
        expect(days(2, 29, 2028)).toEqual(["3-4"]);
        expect(days(2, 29, 2027)).toEqual([]);
    });

    it("rejects a day that does not exist", () => {
        expect(days(2, 30, 2026)).toBeUndefined();
    });
});

describe("getHolidaysInYear substitutes across the turn of a year", () => {
    const rulesWith = (
        observed: "nearest-weekday" | "next-weekday",
    ): HolidayRuleType[] => [
        {
            name: "New Year's Eve",
            date: { kind: "fixed", month: 12, day: 31 },
            observed,
        },
        {
            name: "New Year's Day",
            date: { kind: "fixed", month: 1, day: 1 },
            observed,
        },
    ];
    const observedDays = (
        year: number,
        observed: "nearest-weekday" | "next-weekday",
    ) =>
        getHolidaysInYear({ year, rules: rulesWith(observed) })?.map(
            ({ name, observedDate }) =>
                `${name} ${observedDate.year}-${observedDate.month}-${observedDate.day}`,
        );

    it("moves past the day the earlier year's holiday owns", () => {
        expect(observedDays(2028, "nearest-weekday")).toEqual([
            "New Year's Day 2028-1-3",
            "New Year's Eve 2029-1-2",
        ]);
        expect(observedDays(2027, "nearest-weekday")).toContain(
            "New Year's Eve 2027-12-31",
        );
    });

    it("moves past the day the later year's holiday owns", () => {
        expect(observedDays(2023, "next-weekday")).toContain(
            "New Year's Eve 2024-1-2",
        );
    });

    it("places the earlier year's substitute first", () => {
        // 31 December 2022 is a Saturday and 1 January 2023 a Sunday.
        expect(observedDays(2022, "next-weekday")).toContain(
            "New Year's Eve 2023-1-2",
        );
        expect(observedDays(2023, "next-weekday")).toContain(
            "New Year's Day 2023-1-3",
        );
    });
});

describe("getHolidaysInYear substitutes beside each type of holiday", () => {
    // 25 December 2027 is a Saturday.
    const christmasBeside = (type: HolidayCategoryType) =>
        getHolidaysInYear({
            year: 2027,
            rules: [
                {
                    name: "Christmas Eve",
                    type,
                    date: { kind: "fixed", month: 12, day: 24 },
                },
                {
                    name: "Christmas",
                    date: { kind: "fixed", month: 12, day: 25 },
                    observed: "nearest-weekday",
                },
            ],
        })?.find(({ name }) => name === "Christmas")?.observedDate.day;

    it.each([
        { type: "observance", day: 24 },
        { type: "optional", day: 24 },
        { type: "public", day: 27 },
        { type: "bank", day: 27 },
    ] as const)("observes Christmas on $day beside a $type day", (row) => {
        expect(christmasBeside(row.type)).toBe(row.day);
    });

    it("shares the substitute day of an observance", () => {
        const days = getHolidaysInYear({
            year: 2027,
            rules: [
                {
                    name: "Observance",
                    type: "observance",
                    date: { kind: "fixed", month: 12, day: 25 },
                    observed: "next-weekday",
                },
                {
                    name: "Christmas",
                    date: { kind: "fixed", month: 12, day: 25 },
                    observed: "next-weekday",
                },
            ],
        })?.map(({ observedDate }) => observedDate.day);

        expect(days).toEqual([27, 27]);
    });
});

describe("getHolidaysInYear rule kinds", () => {
    const dayOf = (year: number, rule: HolidayRuleType) =>
        getHolidaysInYear({ year, rules: [rule] })?.map(
            ({ date, observedDate }) => [date, observedDate],
        );

    it("finds the last weekday of a month", () => {
        const date = { year: 2026, month: 5, day: 25 };

        expect(
            dayOf(2026, {
                name: "Spring Bank Holiday",
                date: {
                    kind: "nth-weekday",
                    month: 5,
                    weekday: 1,
                    occurrence: -1,
                },
            }),
        ).toEqual([[date, date]]);
    });

    it("finds the first weekday on or after a day", () => {
        const date = { year: 2026, month: 6, day: 20 };

        expect(
            dayOf(2026, {
                name: "Midsummer Day",
                date: {
                    kind: "weekday-on-or-after",
                    month: 6,
                    day: 20,
                    weekday: 6,
                },
            }),
        ).toEqual([[date, date]]);
    });

    it.each([
        { observed: "next-monday", day: 2 },
        { observed: "sunday-to-monday", day: 2 },
    ] as const)(
        "moves a Sunday holiday with $observed",
        ({ observed, day }) => {
            expect(
                dayOf(2023, {
                    name: "Sunday holiday",
                    date: { kind: "fixed", month: 1, day: 1 },
                    observed,
                })?.[0]?.[1],
            ).toEqual({ year: 2023, month: 1, day });
        },
    );

    it("lists a rule only in its active years", () => {
        const rule: HolidayRuleType = {
            name: "Jubilee",
            date: { kind: "fixed", month: 6, day: 3 },
            activeFromYear: 2025,
            activeUntilYear: 2026,
        };

        expect(dayOf(2024, rule)).toEqual([]);
        expect(dayOf(2025, rule)).toHaveLength(1);
        expect(dayOf(2027, rule)).toEqual([]);
    });

    it("reads a date in another calendar", () => {
        const date = { year: 2026, month: 9, day: 12 };

        expect(
            dayOf(2026, {
                name: "Rosh Hashanah",
                date: {
                    kind: "intl-calendar",
                    calendar: "hebrew",
                    month: 1,
                    day: 1,
                },
            }),
        ).toEqual([[date, date]]);
    });
});

describe("getHolidaysInYear ordinary rules", () => {
    const christmas: HolidayRuleType = {
        name: "Christmas",
        date: { kind: "fixed", month: 12, day: 25 },
    };
    const datesOf = (year: number, date: HolidayRuleType["date"]) =>
        getHolidaysInYear({ year, rules: [{ name: "Day", date }] })?.map(
            (holiday) => `${holiday.date.month}-${holiday.date.day}`,
        );

    it("counts a weekday from the start of a month", () => {
        const thanksgiving = {
            kind: "nth-weekday",
            month: 11,
            weekday: 4,
            occurrence: 4,
        } as const;

        expect(datesOf(2026, thanksgiving)).toEqual(["11-26"]);
        expect(datesOf(2026, { ...thanksgiving, occurrence: 5 })).toEqual([]);
    });

    it("reads the date a year table has for the year", () => {
        const table = {
            kind: "year-table",
            dates: { 2026: { year: 2026, month: 11, day: 8 } },
        } as const;

        expect(datesOf(2026, table)).toEqual(["11-8"]);
        expect(datesOf(2027, table)).toEqual([]);
    });

    it("orders two holidays of one day by name", () => {
        expect(
            getHolidaysInYear({
                year: 2026,
                rules: [
                    christmas,
                    { ...christmas, name: "Quaid-e-Azam Day" },
                    { ...christmas, name: "Big Day" },
                ],
            })?.map((holiday) => holiday.name),
        ).toEqual(["Big Day", "Christmas", "Quaid-e-Azam Day"]);
    });

    it.each([
        { fault: "a year that is not whole", rule: { activeFromYear: 2.5 } },
        {
            fault: "a month past December",
            rule: { date: { kind: "fixed", month: 13, day: 1 } },
        },
        {
            fault: "an Easter offset over a year",
            rule: { date: { kind: "easter-offset", days: 400 } },
        },
        {
            fault: "a year table under the wrong year",
            rule: {
                date: {
                    kind: "year-table",
                    dates: { 2026: { year: 2027, month: 1, day: 1 } },
                },
            },
        },
        {
            fault: "a calendar name of the wrong form",
            rule: {
                date: {
                    kind: "intl-calendar",
                    calendar: "no",
                    month: 1,
                    day: 1,
                },
            },
        },
        { fault: "an unknown kind", rule: { date: { kind: "lunar" } } },
    ])("returns undefined for $fault", ({ rule }) => {
        expect(
            getHolidaysInYear({
                year: 2026,
                rules: [{ ...christmas, ...rule } as HolidayRuleType],
            }),
        ).toBeUndefined();
    });
});
