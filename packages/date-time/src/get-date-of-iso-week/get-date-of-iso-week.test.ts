import { describe, expect, it } from "vitest";
import { getIsoWeek } from "../get-iso-week/get-iso-week.js";
import { getIsoWeekYear } from "../get-iso-week-year/get-iso-week-year.js";
import { getIsoWeeksInYear } from "../get-iso-weeks-in-year/get-iso-weeks-in-year.js";
import { getDateOfIsoWeek } from "./get-date-of-iso-week.js";
import type { WeekdayType } from "../types/time.type.js";

const weekdays: WeekdayType[] = [1, 2, 3, 4, 5, 6, 7];

describe("getDateOfIsoWeek", () => {
    it("matches every documented example", () => {
        expect(
            getDateOfIsoWeek({
                year: 2026,
                week: 1,
                timeZone: "UTC",
            })?.toISOString(),
        ).toBe("2025-12-29T00:00:00.000Z");
        expect(
            getDateOfIsoWeek({
                year: 2026,
                week: 1,
                weekday: 7,
                timeZone: "UTC",
            })?.toISOString(),
        ).toBe("2026-01-04T00:00:00.000Z");
        expect(
            getDateOfIsoWeek({
                year: 2026,
                week: 53,
                weekday: 7,
                timeZone: "UTC",
            })?.toISOString(),
        ).toBe("2027-01-03T00:00:00.000Z");
        expect(
            getDateOfIsoWeek({ year: 2021, week: 53, timeZone: "UTC" }),
        ).toBeUndefined();
    });

    it("defaults weekday to Monday and reads the start of the day in the zone", () => {
        expect(
            getDateOfIsoWeek({
                year: 2026,
                week: 1,
                weekday: 1,
                timeZone: "UTC",
            })?.toISOString(),
        ).toBe(
            getDateOfIsoWeek({
                year: 2026,
                week: 1,
                timeZone: "UTC",
            })?.toISOString(),
        );
        expect(
            getDateOfIsoWeek({
                year: 2026,
                week: 1,
                timeZone: "America/New_York",
            })?.toISOString(),
        ).toBe("2025-12-29T05:00:00.000Z");
        expect(
            getDateOfIsoWeek({
                year: 2026,
                week: 1,
                timeZone: "Asia/Kolkata",
            })?.toISOString(),
        ).toBe("2025-12-28T18:30:00.000Z");
        const omittedZone = getDateOfIsoWeek({ year: 2026, week: 1 });
        const systemZone = getDateOfIsoWeek({
            year: 2026,
            week: 1,
            timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        });
        expect(omittedZone?.getTime()).toBe(systemZone?.getTime());
    });

    it("round-trips every week and weekday through getIsoWeek and getIsoWeekYear", () => {
        const years = [2012, 2013, 2014, 2015, 2016, 2017, 2018, 2020, 2026];
        for (const year of years) {
            const weeks = getIsoWeeksInYear(year);
            expect(weeks).toBeDefined();
            for (let week = 1; week <= (weeks as number); week += 1) {
                for (const weekday of weekdays) {
                    const date = getDateOfIsoWeek({
                        year,
                        week,
                        weekday,
                        timeZone: "UTC",
                    });
                    expect(date).toBeDefined();
                    expect(
                        getIsoWeekYear({ date: date as Date, timeZone: "UTC" }),
                    ).toBe(year);
                    expect(
                        getIsoWeek({ date: date as Date, timeZone: "UTC" }),
                    ).toBe(week);
                }
            }
        }
    });

    it("returns undefined for a non-integer or out-of-range year or week", () => {
        expect(
            getDateOfIsoWeek({ year: 2026.5, week: 1, timeZone: "UTC" }),
        ).toBeUndefined();
        expect(
            getDateOfIsoWeek({
                year: Number.NaN,
                week: 1,
                timeZone: "UTC",
            }),
        ).toBeUndefined();
        expect(
            getDateOfIsoWeek({
                year: Number.POSITIVE_INFINITY,
                week: 1,
                timeZone: "UTC",
            }),
        ).toBeUndefined();
        expect(
            getDateOfIsoWeek({ year: 275_761, week: 1, timeZone: "UTC" }),
        ).toBeUndefined();
        expect(
            getDateOfIsoWeek({ year: -271_822, week: 1, timeZone: "UTC" }),
        ).toBeUndefined();
        expect(
            getDateOfIsoWeek({ year: 2026, week: 0, timeZone: "UTC" }),
        ).toBeUndefined();
        expect(
            getDateOfIsoWeek({ year: 2026, week: 54, timeZone: "UTC" }),
        ).toBeUndefined();
        expect(
            getDateOfIsoWeek({ year: 2026, week: 1.5, timeZone: "UTC" }),
        ).toBeUndefined();
        expect(
            getDateOfIsoWeek({
                year: 2026,
                week: Number.NaN,
                timeZone: "UTC",
            }),
        ).toBeUndefined();
    });

    it("returns undefined for an unusable zone or a day outside the Date range", () => {
        expect(
            getDateOfIsoWeek({
                year: 2026,
                week: 1,
                timeZone: "Mars/Base",
            }),
        ).toBeUndefined();
        expect(
            getDateOfIsoWeek({
                year: -271_821,
                week: 1,
                timeZone: "UTC",
            }),
        ).toBeUndefined();
    });

    it("returns a new Date and does not mutate a frozen arguments object", () => {
        const input = Object.freeze({
            year: 2026,
            week: 1,
            weekday: 1 as WeekdayType,
            timeZone: "UTC",
        });
        const first = getDateOfIsoWeek(input);
        const second = getDateOfIsoWeek(input);

        expect(first).toBeInstanceOf(Date);
        expect(second).toBeInstanceOf(Date);
        expect(first).not.toBe(second);
        expect(first?.toISOString()).toBe("2025-12-29T00:00:00.000Z");
        expect(input).toEqual({
            year: 2026,
            week: 1,
            weekday: 1,
            timeZone: "UTC",
        });
    });

    it("gives undefined for a day the zone skipped whole", () => {
        expect(
            getDateOfIsoWeek({
                year: 2011,
                week: 52,
                weekday: 5,
                timeZone: "Pacific/Apia",
            }),
        ).toBeUndefined();
        expect(
            getDateOfIsoWeek({
                year: 2011,
                week: 52,
                weekday: 6,
                timeZone: "Pacific/Apia",
            })?.toISOString(),
        ).toBe("2011-12-30T10:00:00.000Z");
        expect(
            getDateOfIsoWeek({
                year: 1993,
                week: 33,
                weekday: 6,
                timeZone: "Pacific/Kwajalein",
            }),
        ).toBeUndefined();
    });
});
