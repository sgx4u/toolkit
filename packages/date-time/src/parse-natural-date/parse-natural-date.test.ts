import { describe, expect, it, vi } from "vitest";
import { Temporal } from "temporal-polyfill";
import {
    findDatesInText,
    parseNaturalDate,
    parseNaturalDateRange,
} from "../natural-language.js";

const now = { now: "2026-11-26T12:00:00Z", timeZone: "UTC" };

describe("natural language", () => {
    it("reads relative days, weekdays, month names, and ranges", () => {
        expect(
            parseNaturalDate({ text: "tomorrow", ...now })?.toISOString(),
        ).toBe("2026-11-27T00:00:00.000Z");
        expect(
            parseNaturalDate({ text: "in 3 days", ...now })?.toISOString(),
        ).toBe("2026-11-29T12:00:00.000Z");
        expect(
            parseNaturalDate({
                text: "next Friday at 4pm",
                ...now,
            })?.toISOString(),
        ).toBe("2026-12-04T16:00:00.000Z");
        expect(
            parseNaturalDate({ text: "Dec 25", ...now })?.toISOString(),
        ).toBe("2026-12-25T00:00:00.000Z");
        expect(
            parseNaturalDate({
                text: "Dec 25",
                ...{
                    ...now,
                    preferFuture: false,
                    now: "2026-12-26T00:00:00Z",
                },
            })?.toISOString(),
        ).toBe("2026-12-25T00:00:00.000Z");
        expect(
            parseNaturalDate({
                text: "tomorrow at 17:30",
                ...now,
            })?.toISOString(),
        ).toBe("2026-11-27T17:30:00.000Z");
        expect(
            parseNaturalDate({
                text: "tomorrow at 12am",
                ...now,
            })?.toISOString(),
        ).toBe("2026-11-27T00:00:00.000Z");
        expect(
            parseNaturalDate({
                text: "tomorrow at 12pm",
                ...now,
            })?.toISOString(),
        ).toBe("2026-11-27T12:00:00.000Z");
        expect(
            parseNaturalDate({ text: "tomorrow at 13pm", ...now }),
        ).toBeUndefined();
        expect(
            parseNaturalDate({ text: "tomorrow 100:30", ...now }),
        ).toBeUndefined();
        expect(
            parseNaturalDate({ text: "tomorrow17:30", ...now }),
        ).toBeUndefined();
        expect(
            parseNaturalDateRange({ text: "from Monday to", ...now }),
        ).toBeUndefined();
        expect(
            parseNaturalDate({ text: "not a date", ...now }),
        ).toBeUndefined();
        expect(
            parseNaturalDateRange({
                text: "from Monday to Wednesday",
                ...now,
            })?.end.toISOString(),
        ).toBe("2026-12-03T00:00:00.000Z");
        expect(
            parseNaturalDateRange({
                text: "from Monday to Wednesday",
                now: "2026-11-24T12:00:00Z",
                timeZone: "UTC",
            }),
        ).toMatchObject({
            start: new Date("2026-11-30T00:00:00.000Z"),
            end: new Date("2026-12-03T00:00:00.000Z"),
        });
        expect(
            parseNaturalDateRange({
                text: "Dec 24-26",
                now: "2026-12-25T12:00:00Z",
                timeZone: "UTC",
            }),
        ).toMatchObject({
            start: new Date("2027-12-24T00:00:00.000Z"),
            end: new Date("2027-12-27T00:00:00.000Z"),
        });
        expect(
            parseNaturalDate({
                text: "2026-02-31",
                now: "2026-01-01T00:00:00Z",
                timeZone: "+00:00",
            }),
        ).toBeUndefined();
        expect(
            findDatesInText({
                text: "meet 2026-02-31 please",
                now: "2026-01-01T00:00:00Z",
                timeZone: "UTC",
            }),
        ).toEqual([]);
        expect(
            parseNaturalDateRange({
                text: "this weekend",
                ...now,
            })?.start.toISOString(),
        ).toBe("2026-11-28T00:00:00.000Z");
        expect(findDatesInText({ text: "no dates here", ...now })).toEqual([]);
        expect(
            findDatesInText({
                text: "See you tomorrow",
                ...now,
            })[0]?.start.toISOString(),
        ).toBe("2026-11-27T00:00:00.000Z");
    });
});

describe("parseNaturalDate invalid text, system clock, and invalid now", () => {
    it("throws a TypeError when text is not a string", () => {
        expect(() =>
            parseNaturalDate({ text: 5 as never, timeZone: "UTC" }),
        ).toThrow(TypeError);
    });

    it("uses the system clock when now is omitted", () => {
        vi.useFakeTimers();
        vi.setSystemTime(new Date("2026-11-26T10:00:00Z"));
        try {
            expect(
                parseNaturalDate({
                    text: "tomorrow",
                    timeZone: "UTC",
                })?.toISOString(),
            ).toBe("2026-11-27T00:00:00.000Z");
        } finally {
            vi.useRealTimers();
        }
    });

    it("returns undefined when now is not a date", () => {
        expect(
            parseNaturalDate({
                text: "tomorrow",
                now: "nope",
                timeZone: "UTC",
            }),
        ).toBeUndefined();
    });
});

describe("parseNaturalDate keywords, relative phrases, names, and clocks", () => {
    const now = "2026-11-26T12:00:00Z";

    it.each([
        { scenario: "now", text: "now", expected: "2026-11-26T12:00:00.000Z" },
        {
            scenario: "yesterday",
            text: "yesterday",
            expected: "2026-11-25T00:00:00.000Z",
        },
        {
            scenario: "tonight",
            text: "tonight",
            expected: "2026-11-26T18:00:00.000Z",
        },
        {
            scenario: "a day ago",
            text: "a day ago",
            expected: "2026-11-25T12:00:00.000Z",
        },
        {
            scenario: "an day ago",
            text: "an day ago",
            expected: "2026-11-25T12:00:00.000Z",
        },
        {
            scenario: "in a week",
            text: "in a week",
            expected: "2026-12-03T12:00:00.000Z",
        },
        {
            scenario: "this friday",
            text: "this friday",
            expected: "2026-11-27T00:00:00.000Z",
        },
        {
            scenario: "last friday",
            text: "last friday",
            expected: "2026-11-20T00:00:00.000Z",
        },
        {
            scenario: "a day-first date with a year",
            text: "26 november 2026",
            expected: "2026-11-26T00:00:00.000Z",
        },
        {
            scenario: "a day-first date with an ordinal and no year",
            text: "26th nov",
            expected: "2026-11-26T00:00:00.000Z",
        },
        {
            scenario: "tomorrow at noon",
            text: "tomorrow noon",
            expected: "2026-11-27T12:00:00.000Z",
        },
        {
            scenario: "tomorrow at midnight",
            text: "tomorrow midnight",
            expected: "2026-11-27T00:00:00.000Z",
        },
        {
            scenario: "midnight alone",
            text: "midnight",
            expected: "2026-11-26T00:00:00.000Z",
        },
        {
            scenario: "a clock with a spaced period",
            text: "tomorrow 5 pm",
            expected: "2026-11-27T17:00:00.000Z",
        },
        {
            scenario: "a two-digit afternoon hour with minutes",
            text: "tomorrow 11:30 pm",
            expected: "2026-11-27T23:30:00.000Z",
        },
        {
            scenario: "a morning hour",
            text: "tomorrow 3 am",
            expected: "2026-11-27T03:00:00.000Z",
        },
    ])("reads $scenario", ({ text, expected }) => {
        expect(
            parseNaturalDate({ text, now, timeZone: "UTC" })?.toISOString(),
        ).toBe(expected);
    });

    it.each([
        { scenario: "a day past the month", text: "32 november" },
        { scenario: "an ISO day that does not exist", text: "2026-02-31" },
        { scenario: "an ISO month that does not exist", text: "2026-13-01" },
        {
            scenario: "a named day that does not exist",
            text: "31 february 2026",
        },
        { scenario: "a minute past fifty-nine", text: "tomorrow 4:60" },
        { scenario: "a day of zero", text: "november 0" },
        { scenario: "an unknown month name", text: "5 foo" },
        { scenario: "a period with no hour", text: "tomorrow pm" },
        { scenario: "an hour of three digits", text: "tomorrow 123 pm" },
        { scenario: "an hour past twenty-three", text: "tomorrow at 25" },
        {
            scenario: "an hour past twelve with a period",
            text: "tomorrow at 13 pm",
        },
    ])("returns undefined for $scenario", ({ text }) => {
        expect(
            parseNaturalDate({ text, now, timeZone: "UTC" }),
        ).toBeUndefined();
    });

    it.each([
        {
            scenario: "a weekday later this week",
            text: "friday",
            expected: "2026-11-20T00:00:00.000Z",
        },
        {
            scenario: "a month and day that is still ahead",
            text: "december 25",
            expected: "2025-12-25T00:00:00.000Z",
        },
        {
            scenario: "a month and day that is today",
            text: "november 26",
            expected: "2026-11-26T00:00:00.000Z",
        },
        {
            scenario: "a month and day that already passed",
            text: "march 3",
            expected: "2026-03-03T00:00:00.000Z",
        },
    ])(
        "looks back for $scenario when preferFuture is false",
        ({ text, expected }) => {
            expect(
                parseNaturalDate({
                    text,
                    now,
                    timeZone: "UTC",
                    preferFuture: false,
                })?.toISOString(),
            ).toBe(expected);
        },
    );
});

describe("parseNaturalDate clock without a period", () => {
    it("returns undefined for an hour past twenty-three written with minutes", () => {
        expect(
            parseNaturalDate({
                text: "tomorrow 25:30",
                now: "2026-11-26T12:00:00Z",
                timeZone: "UTC",
            }),
        ).toBeUndefined();
    });

    it("reads a twenty-four-hour clock", () => {
        expect(
            parseNaturalDate({
                text: "tomorrow 14:30",
                now: "2026-11-26T12:00:00Z",
                timeZone: "UTC",
            })?.toISOString(),
        ).toBe("2026-11-27T14:30:00.000Z");
    });
});

describe("parseNaturalDate edge phrases", () => {
    const read = (text: string, preferFuture?: boolean) =>
        parseNaturalDate({
            text,
            ...now,
            ...(preferFuture === undefined ? {} : { preferFuture }),
        })?.toISOString();

    it("returns undefined for an offset past the Date range", () => {
        expect(read("in 99999999999 days")).toBeUndefined();
        expect(read("99999999999 years ago")).toBeUndefined();
    });

    it("reads at with noon, midnight, and a bare hour", () => {
        expect(read("tomorrow at noon")).toBe("2026-11-27T12:00:00.000Z");
        expect(read("tomorrow at midnight")).toBe("2026-11-27T00:00:00.000Z");
        expect(read("tomorrow at 5")).toBe("2026-11-27T05:00:00.000Z");
        expect(read("tomorrow at 17:30")).toBe("2026-11-27T17:30:00.000Z");
    });

    it("reads a leap day in the next or previous leap year", () => {
        expect(read("feb 29")).toBe("2028-02-29T00:00:00.000Z");
        expect(read("feb 29", false)).toBe("2024-02-29T00:00:00.000Z");
        expect(read("29 feb")).toBe("2028-02-29T00:00:00.000Z");
        expect(read("feb 30")).toBeUndefined();
        expect(read("feb 29 2027")).toBeUndefined();
    });

    it("keeps a leap day that is today", () => {
        expect(
            parseNaturalDate({
                text: "feb 29",
                now: "2028-02-29T12:00:00Z",
                timeZone: "UTC",
            })?.toISOString(),
        ).toBe("2028-02-29T00:00:00.000Z");
    });

    it("reads a year after a comma", () => {
        expect(read("Dec 25, 2027")).toBe("2027-12-25T00:00:00.000Z");
    });
});

describe("parseNaturalDate days that daylight saving moved", () => {
    it.each([
        {
            text: "tomorrow",
            now: "2022-09-11T12:00:00Z",
            timeZone: "America/Santiago",
            expected: "2022-09-12T03:00:00.000Z",
        },
        {
            text: "yesterday",
            now: "2022-09-12T12:00:00Z",
            timeZone: "America/Santiago",
            expected: "2022-09-11T04:00:00.000Z",
        },
        {
            text: "this friday",
            now: "1997-10-06T12:00:00Z",
            timeZone: "America/Araguaina",
            expected: "1997-10-10T02:00:00.000Z",
        },
        {
            text: "next friday",
            now: "1997-09-29T12:00:00Z",
            timeZone: "America/Araguaina",
            expected: "1997-10-10T02:00:00.000Z",
        },
        {
            text: "last friday",
            now: "1997-10-13T12:00:00Z",
            timeZone: "America/Araguaina",
            expected: "1997-10-10T02:00:00.000Z",
        },
        {
            text: "wednesday",
            now: "1985-04-03T09:00:00Z",
            timeZone: "Asia/Amman",
            preferFuture: false,
            expected: "1985-04-02T21:00:00.000Z",
        },
        {
            text: "2022-09-11",
            now: "2022-09-01T12:00:00Z",
            timeZone: "America/Santiago",
            expected: "2022-09-11T04:00:00.000Z",
        },
        {
            text: "sep 11",
            now: "2022-09-01T12:00:00Z",
            timeZone: "America/Santiago",
            expected: "2022-09-11T04:00:00.000Z",
        },
    ])(
        "reads $text at the start of its civil day in $timeZone",
        ({ expected, ...options }) => {
            expect(parseNaturalDate(options)?.toISOString()).toBe(expected);
        },
    );

    it("matches Temporal on every day since 1990 whose midnight does not exist, in the zones that skip it", () => {
        const names = [
            "monday",
            "tuesday",
            "wednesday",
            "thursday",
            "friday",
            "saturday",
            "sunday",
        ];
        let checked = 0;
        for (const timeZone of [
            "Africa/Cairo",
            "America/Araguaina",
            "America/Asuncion",
            "America/Campo_Grande",
            "America/Havana",
            "America/Santiago",
            "America/Sao_Paulo",
            "Asia/Amman",
            "Asia/Beirut",
            "Asia/Damascus",
            "Asia/Gaza",
            "Asia/Tehran",
            "Pacific/Apia",
        ]) {
            let cursor = Temporal.Instant.from(
                "1990-01-01T00:00:00Z",
            ).toZonedDateTimeISO(timeZone);
            for (let step = 0; step < 60; step += 1) {
                const next = cursor.getTimeZoneTransition("next");
                if (next === null || next.year > 2030) break;

                cursor = next;
                const day = next.toPlainDate();
                const start = day.toZonedDateTime(timeZone);
                if (start.hour === 0) continue;

                const startOfDay = (offset: number) =>
                    day.add({ days: offset }).toZonedDateTime(timeZone)
                        .epochMilliseconds;
                const now = day.toZonedDateTime({
                    timeZone,
                    plainTime: "12:00:00",
                }).epochMilliseconds;
                const cases = [
                    ["tomorrow", startOfDay(1)],
                    ["yesterday", startOfDay(-1)],
                    [
                        `this ${names[day.dayOfWeek - 1] as string}`,
                        start.epochMilliseconds,
                    ],
                ] as const;
                for (const [text, expected] of cases) {
                    expect(
                        parseNaturalDate({ text, now, timeZone })?.getTime(),
                    ).toBe(expected);
                    checked += 1;
                }
            }
        }

        expect(checked).toBeGreaterThan(100);
    });
});
