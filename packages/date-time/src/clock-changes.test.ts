import { describe, expect, it } from "vitest";
import {
    addDuration,
    compareDates,
    createDate,
    createMonthCalendarGrid,
    differenceInBusinessHours,
    endOfUnit,
    findClosestDate,
    findClosestDateIndex,
    findDatesInText,
    formatIsoDate,
    getDateParts,
    getDayOfYear,
    getEarliestDate,
    getLatestDate,
    getNextBusinessHoursStart,
    getNextCronRuns,
    isBusinessDay,
    isHoliday,
    isSameUnit,
    isWeekend,
    parseDateWithPattern,
    parseIsoDate,
    parseIsoDateTime,
    parseLocaleDate,
    parseNaturalDate,
    parseNaturalDateRange,
    roundToUnit,
    startOfUnit,
    toDate,
} from "./index.js";

const everyDay = [1, 2, 3, 4, 5, 6, 7] as const;

function iso(date: Date | undefined): string | undefined {
    return date?.toISOString();
}

describe("clock changes", () => {
    it("runs cron at a midnight that daylight saving repeats, once", () => {
        const search = {
            schedule: "0 0 * * *",
            timeZone: "America/Havana",
            count: 1,
        } as const;
        expect(
            getNextCronRuns({ ...search, now: "2030-11-03T04:00:00Z" })?.map(
                iso,
            ),
        ).toEqual(["2030-11-03T04:00:00.000Z"]);
        expect(
            getNextCronRuns({ ...search, now: "2030-11-03T04:01:00Z" })?.map(
                iso,
            ),
        ).toEqual(["2030-11-04T05:00:00.000Z"]);
    });

    it("runs cron after a midnight that daylight saving skips", () => {
        expect(
            getNextCronRuns({
                schedule: "0 0 * * *",
                now: "2030-03-09T12:00:00Z",
                timeZone: "America/Havana",
                count: 3,
            })?.map(iso),
        ).toEqual([
            "2030-03-11T04:00:00.000Z",
            "2030-03-12T04:00:00.000Z",
            "2030-03-13T04:00:00.000Z",
        ]);
        expect(
            getNextCronRuns({
                schedule: "0 0 * * *",
                now: "2027-09-04T12:00:00Z",
                timeZone: "America/Santiago",
                count: 3,
            })?.map(iso),
        ).toEqual([
            "2027-09-06T03:00:00.000Z",
            "2027-09-07T03:00:00.000Z",
            "2027-09-08T03:00:00.000Z",
        ]);
    });

    it("counts business hours on a day whose midnight was skipped", () => {
        expect(
            differenceInBusinessHours({
                earlier: "2027-04-29T10:00:00Z",
                later: "2027-05-02T17:45:00Z",
                timeZone: "Africa/Cairo",
                businessHours: [],
            }),
        ).toBe(35);
        expect(
            differenceInBusinessHours({
                earlier: "2026-03-29T00:00:00Z",
                later: "2026-03-29T03:00:00Z",
                timeZone: "Europe/London",
                businessHours: [{ start: "00:00", end: "01:30" }],
                workingDays: everyDay,
            }),
        ).toBe(1);
        expect(
            iso(
                getNextBusinessHoursStart({
                    date: "2026-04-23T12:00:00Z",
                    timeZone: "Africa/Cairo",
                    businessHours: [{ start: "00:00", end: "00:45" }],
                    workingDays: everyDay,
                }),
            ),
        ).toBe("2026-04-24T21:00:00.000Z");
    });

    it("starts and ends a day when midnight is skipped or repeated", () => {
        expect(
            iso(
                endOfUnit({
                    date: "1991-10-20T03:17:00Z",
                    unit: "day",
                    timeZone: "America/Sao_Paulo",
                }),
            ),
        ).toBe("1991-10-21T01:59:59.999Z");
        expect(
            iso(
                roundToUnit({
                    date: "2027-04-30T05:48:19.403Z",
                    unit: "day",
                    mode: "up",
                    timeZone: "Africa/Cairo",
                }),
            ),
        ).toBe("2027-04-30T21:00:00.000Z");
        const timeZone = "America/Havana";
        expect(
            iso(
                startOfUnit({
                    date: "2026-11-01T04:30:00Z",
                    unit: "day",
                    timeZone,
                }),
            ),
        ).toBe("2026-11-01T04:00:00.000Z");
        expect(
            iso(
                endOfUnit({
                    date: "2026-11-01T14:00:00Z",
                    unit: "day",
                    timeZone,
                }),
            ),
        ).toBe("2026-11-02T04:59:59.999Z");
        expect(
            isSameUnit({
                first: "2026-11-01T04:30:00Z",
                second: "2026-11-01T14:00:00Z",
                unit: "day",
                timeZone,
            }),
        ).toBe(true);
    });

    it("reads a date-only string as midnight in the given zone", () => {
        const date = "2026-01-01";
        const midnightInKolkata = "2025-12-31T18:30:00.000Z";
        const timeZone = "Asia/Kolkata";
        expect(iso(toDate({ date, timeZone }))).toBe(midnightInKolkata);
        expect(
            compareDates({ first: date, second: midnightInKolkata, timeZone }),
        ).toBe(0);
        expect(iso(getEarliestDate({ dates: [date], timeZone }))).toBe(
            midnightInKolkata,
        );
        expect(iso(getLatestDate({ dates: [date], timeZone }))).toBe(
            midnightInKolkata,
        );
        expect(
            iso(
                findClosestDate({
                    target: date,
                    candidates: [date],
                    timeZone,
                }),
            ),
        ).toBe(midnightInKolkata);
        expect(
            findClosestDateIndex({
                target: midnightInKolkata,
                candidates: ["2026-01-01T00:00:00Z", date],
                timeZone,
            }),
        ).toBe(1);
    });

    it("builds and moves wall-clock time across a spring-forward gap", () => {
        expect(
            iso(
                createDate({
                    year: 2024,
                    month: 3,
                    day: 10,
                    hour: 2,
                    minute: 30,
                    timeZone: "America/New_York",
                }),
            ),
        ).toBe("2024-03-10T07:30:00.000Z");
        expect(
            iso(
                addDuration({
                    date: "2024-03-10T06:30:00Z",
                    duration: { hours: 1 },
                    timeZone: "America/New_York",
                }),
            ),
        ).toBe("2024-03-10T07:30:00.000Z");
    });
});

describe("a calendar day the zone skipped whole", () => {
    const timeZone = "Pacific/Apia";
    const skipped = "2011-12-30";

    it("is not a date for a date-only string", () => {
        expect(toDate({ date: skipped, timeZone })).toBeUndefined();
        expect(parseIsoDate({ value: skipped, timeZone })).toBeUndefined();
        expect(formatIsoDate({ date: skipped, timeZone })).toBeUndefined();
        expect(getDateParts({ date: skipped, timeZone })).toBeUndefined();
        expect(getDayOfYear({ date: skipped, timeZone })).toBeUndefined();
        expect(
            compareDates({ first: skipped, second: "2011-12-31", timeZone }),
        ).toBeUndefined();
        expect(
            toDate({ date: "1993-08-21", timeZone: "Pacific/Kwajalein" }),
        ).toBeUndefined();
    });

    it("gives false from the predicates", () => {
        expect(isWeekend({ date: skipped, timeZone })).toBe(false);
        expect(
            isBusinessDay({
                date: skipped,
                workingDays: [1, 2, 3, 4, 5, 6, 7],
                timeZone,
            }),
        ).toBe(false);
        expect(
            isSameUnit({
                first: skipped,
                second: "2011-12-31",
                unit: "day",
                timeZone,
            }),
        ).toBe(false);
        expect(
            isHoliday({ date: skipped, holidays: [skipped], timeZone }),
        ).toBe(false);
        expect(
            isHoliday({ date: "2011-12-31", holidays: [skipped], timeZone }),
        ).toBe(false);
    });

    it("keeps the days on both sides", () => {
        expect(toDate({ date: "2011-12-29", timeZone })?.toISOString()).toBe(
            "2011-12-29T10:00:00.000Z",
        );
        expect(toDate({ date: "2011-12-31", timeZone })?.toISOString()).toBe(
            "2011-12-30T10:00:00.000Z",
        );
    });

    it("follows disambiguation when the day is given as fields", () => {
        expect(
            createDate({
                year: 2011,
                month: 12,
                day: 30,
                timeZone,
            })?.toISOString(),
        ).toBe("2011-12-30T10:00:00.000Z");
    });

    it("keeps a grid cell that starts with the day after it", () => {
        const days = createMonthCalendarGrid({
            year: 2011,
            month: 12,
            timeZone,
        })
            ?.weeks.flatMap((week) => week.days)
            .filter((day) => day.isInMonth);
        expect(days).toHaveLength(31);
        expect(days?.[29]?.date.toISOString()).toBe("2011-12-30T10:00:00.000Z");
        expect(days?.[30]?.date.toISOString()).toBe("2011-12-30T10:00:00.000Z");
    });
});

describe("a written date on a day the zone skipped whole", () => {
    const timeZone = "Pacific/Apia";
    const now = "2011-12-29T00:00:00Z";

    it("gives undefined from every parser that places it in the zone", () => {
        expect(
            parseDateWithPattern({
                value: "2011-12-30",
                pattern: "yyyy-MM-dd",
                timeZone,
            }),
        ).toBeUndefined();
        expect(
            parseDateWithPattern({
                value: "2011-12-30 10:00",
                pattern: "yyyy-MM-dd HH:mm",
                timeZone,
            }),
        ).toBeUndefined();
        expect(
            parseDateWithPattern({
                value: "1993-08-21",
                pattern: "yyyy-MM-dd",
                timeZone: "Pacific/Kwajalein",
            }),
        ).toBeUndefined();
        expect(
            parseLocaleDate({ value: "30/12/2011", locale: "en-GB", timeZone }),
        ).toBeUndefined();
        expect(
            parseIsoDateTime({
                value: "2011-12-30T10:00:00",
                defaultTimeZone: timeZone,
            }),
        ).toBeUndefined();
        for (const text of ["2011-12-30", "30 December 2011"]) {
            expect(parseNaturalDate({ text, now, timeZone })).toBeUndefined();
        }
        expect(
            parseNaturalDateRange({
                text: "2011-12-29 to 2011-12-30",
                now,
                timeZone,
            }),
        ).toBeUndefined();
        expect(
            findDatesInText({ text: "meet on 2011-12-30", now, timeZone }),
        ).toEqual([]);
    });

    it("keeps the day after it", () => {
        const next = "2011-12-30T10:00:00.000Z";
        expect(
            parseDateWithPattern({
                value: "2011-12-31",
                pattern: "yyyy-MM-dd",
                timeZone,
            })?.toISOString(),
        ).toBe(next);
        expect(
            parseLocaleDate({
                value: "31/12/2011",
                locale: "en-GB",
                timeZone,
            })?.toISOString(),
        ).toBe(next);
        expect(
            parseNaturalDate({
                text: "2011-12-31",
                now,
                timeZone,
            })?.toISOString(),
        ).toBe(next);
    });
});
