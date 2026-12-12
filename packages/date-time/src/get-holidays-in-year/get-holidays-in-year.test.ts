import { describe, expect, it } from "vitest";
import {
    createHolidayPredicate,
    getHoliday,
    getHolidaysInYear,
    getObservedDate,
    isHoliday,
} from "../index.js";

describe("holiday rules", () => {
    it("observes a Saturday holiday on Friday and finds Good Friday", () => {
        expect(
            getObservedDate({
                date: { year: 2020, month: 7, day: 4 },
                policy: "nearest-weekday",
            }),
        ).toEqual({
            year: 2020,
            month: 7,
            day: 3,
        });
        expect(
            getObservedDate({
                date: { year: 2020, month: 7, day: 4 },
                policy: "next-monday",
            }),
        ).toEqual({
            year: 2020,
            month: 7,
            day: 6,
        });
        const holidays = getHolidaysInYear({
            year: 2026,
            rules: [
                {
                    name: "Good Friday",
                    date: { kind: "easter-offset", days: -2 },
                },
                {
                    name: "Christmas",
                    date: { kind: "fixed", month: 12, day: 25 },
                },
            ],
        });
        expect(holidays?.[0]).toMatchObject({
            name: "Good Friday",
            date: { year: 2026, month: 4, day: 3 },
        });
        expect(
            getHoliday({
                date: "2020-07-03T00:00:00Z",
                rules: [
                    {
                        name: "Independence Day",
                        date: { kind: "fixed", month: 7, day: 4 },
                        observed: "nearest-weekday",
                    },
                ],
                timeZone: "UTC",
            })?.name,
        ).toBe("Independence Day");
        expect(
            isHoliday({
                date: "2026-12-25T00:00:00Z",
                holidays: [{ date: "2026-12-25", name: "Christmas" }],
                timeZone: "UTC",
            }),
        ).toBe(true);
        const predicate = createHolidayPredicate({
            rules: [
                {
                    name: "Republic Day",
                    date: { kind: "fixed", month: 1, day: 26 },
                },
            ],
            timeZone: "Asia/Kolkata",
        });
        expect(predicate(new Date("2026-01-25T18:30:00Z"))).toBe(true);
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
});

describe("getHolidaysInYear invalid rules", () => {
    it("throws a TypeError when rules is not an array", () => {
        expect(() =>
            getHolidaysInYear({ year: 2026, rules: "nope" as never }),
        ).toThrow(TypeError);
    });
});

describe("getHolidaysInYear rule kinds and ordering", () => {
    const names = (
        year: number,
        rules: Parameters<typeof getHolidaysInYear>[0]["rules"],
    ) =>
        getHolidaysInYear({ year, rules })?.map((holiday) => [
            holiday.name,
            `${String(holiday.date.year)}-${String(holiday.date.month)}-${String(holiday.date.day)}`,
        ]);

    it.each([
        { scenario: "before activeFromYear", year: 2019 },
        { scenario: "after activeUntilYear", year: 2031 },
    ])("skips a rule that is inactive $scenario", ({ year }) => {
        expect(
            names(year, [
                {
                    name: "Limited",
                    date: { kind: "fixed", month: 7, day: 1 },
                    activeFromYear: 2020,
                    activeUntilYear: 2030,
                },
            ]),
        ).toEqual([]);
    });

    it("keeps a rule that is active inside its years", () => {
        expect(
            names(2025, [
                {
                    name: "Limited",
                    date: { kind: "fixed", month: 7, day: 1 },
                    activeFromYear: 2020,
                    activeUntilYear: 2030,
                },
            ]),
        ).toEqual([["Limited", "2025-7-1"]]);
    });

    it("orders holidays on the same date by name", () => {
        expect(
            names(2026, [
                { name: "Beta", date: { kind: "fixed", month: 7, day: 1 } },
                { name: "Alpha", date: { kind: "fixed", month: 7, day: 1 } },
            ]),
        ).toEqual([
            ["Alpha", "2026-7-1"],
            ["Beta", "2026-7-1"],
        ]);
    });

    it.each([
        {
            scenario: "a fifth weekday that the month lacks",
            rule: { kind: "nth-weekday", month: 2, weekday: 1, occurrence: 5 },
            expected: [],
        },
        {
            scenario: "the last weekday of the month",
            rule: { kind: "nth-weekday", month: 2, weekday: 1, occurrence: -1 },
            expected: [["Rule", "2026-2-23"]],
        },
        {
            scenario: "a fifth-from-last weekday that the month lacks",
            rule: { kind: "nth-weekday", month: 2, weekday: 1, occurrence: -5 },
            expected: [],
        },
        {
            scenario: "the last Sunday of a month",
            rule: { kind: "nth-weekday", month: 3, weekday: 7, occurrence: -1 },
            expected: [["Rule", "2026-3-29"]],
        },
    ] as const)("resolves $scenario", ({ rule, expected }) => {
        expect(names(2026, [{ name: "Rule", date: rule }])).toEqual(expected);
    });

    it("returns nothing for an Easter rule outside the supported years", () => {
        expect(
            names(1500, [
                { name: "Easter", date: { kind: "easter-offset", days: 0 } },
            ]),
        ).toEqual([]);
    });

    it("returns nothing for a year-table rule without that year", () => {
        expect(
            names(2026, [
                {
                    name: "Published",
                    date: {
                        kind: "year-table",
                        dates: { 2025: { year: 2025, month: 3, day: 1 } },
                    },
                },
            ]),
        ).toEqual([]);
    });

    it.each([
        {
            scenario: "the Islamic new year",
            calendar: "islamic-umalqura",
            expected: [["Rule", "2026-6-16"]],
        },
        {
            scenario: "the Lunar new year",
            calendar: "chinese",
            expected: [["Rule", "2026-2-17"]],
        },
    ])("finds $scenario with a calendar rule", ({ calendar, expected }) => {
        expect(
            names(2026, [
                {
                    name: "Rule",
                    date: { kind: "intl-calendar", calendar, month: 1, day: 1 },
                },
            ]),
        ).toEqual(expected);
    });
});

describe("holiday rules that are not valid", () => {
    const read = (rule: object): unknown =>
        getHolidaysInYear({
            year: 2026,
            rules: [
                {
                    name: "Test",
                    date: { kind: "fixed", month: 1, day: 1 },
                    ...rule,
                },
            ],
        } as never);

    it.each([
        [{ name: 1 }, TypeError, "rules[0].name"],
        [{ type: "party" }, RangeError, "rules[0].type"],
        [{ observed: "never" }, RangeError, "rules[0].observed"],
        [
            {
                date: {
                    kind: "nth-weekday",
                    month: 1,
                    weekday: 1,
                    occurrence: 0,
                },
            },
            RangeError,
            "occurrence",
        ],
        [
            { date: { kind: "easter-offset", days: 1, tradition: "other" } },
            RangeError,
            "tradition",
        ],
        [{ date: { kind: "year-table", dates: null } }, TypeError, "dates"],
        [
            {
                date: {
                    kind: "intl-calendar",
                    month: 1,
                    day: 1,
                    calendar: 1,
                },
            },
            RangeError,
            "calendar",
        ],
        [
            {
                date: {
                    kind: "intl-calendar",
                    month: 1,
                    day: 1,
                    calendar: "not a calendar",
                },
            },
            RangeError,
            "calendar",
        ],
    ] as const)("rejects %j", (rule, errorType, argumentName) => {
        expect(() => read(rule)).toThrow(errorType);
        expect(() => read(rule)).toThrow(argumentName);
    });
});
