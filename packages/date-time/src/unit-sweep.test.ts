import { describe, expect, it } from "vitest";
import {
    bucketDatesByUnit,
    differenceAsDuration,
    differenceInCalendarUnit,
    differenceInUnit,
    endOfUnit,
    formatRelativeTime,
    getCountdownParts,
    getIntervalDuration,
    getMillisecondsUntilNextUnit,
    getRelativeTimeParts,
    isSameUnit,
    listDatesInInterval,
    millisecondsToDuration,
    normalizeDuration,
    removeDuplicateDates,
    roundDuration,
    roundToUnit,
    startOfUnit,
} from "./index.js";
import type { DurationType } from "./types/duration.type.js";
import type { TimeUnitType } from "./types/time.type.js";

const timeZone = "UTC";
const earlier = "2026-01-01T00:00:00.000Z";
const later = "2027-08-19T13:14:15.016Z";
const elapsed = Date.parse(later) - Date.parse(earlier);

type RowType = {
    /** The start of the unit that holds `later`, and of the next one. */
    start: string;
    next: string;
    /** Whole units from `earlier` to `later`, and the nearest count. */
    count: number;
    nearest: number;
    text: string;
    /** The difference with this unit as `smallestUnit`, `largestUnit`, and both. */
    smallest: DurationType;
    largest: DurationType;
    only: DurationType;
    /** 500 days and 13 hours from `earlier`, rounded to this unit. */
    rounded: DurationType;
    /** 170 hours balanced up to this unit. */
    balanced: DurationType;
};

const clockRest = {
    hours: 13,
    minutes: 14,
    seconds: 15,
    milliseconds: 16,
};
const inDays = { days: 7, hours: 2 };

const rows: Record<TimeUnitType, RowType> = {
    year: {
        start: "2027-01-01T00:00:00.000Z",
        next: "2028-01-01T00:00:00.000Z",
        count: 1,
        nearest: 2,
        text: "in 2 years",
        smallest: { years: 1 },
        largest: { years: 1, months: 7, days: 18, ...clockRest },
        only: { years: 1 },
        rounded: { years: 1 },
        balanced: inDays,
    },
    quarter: {
        start: "2027-07-01T00:00:00.000Z",
        next: "2027-10-01T00:00:00.000Z",
        count: 6,
        nearest: 7,
        text: "in 7 quarters",
        smallest: { years: 1, months: 6 },
        largest: { months: 19, days: 18, ...clockRest },
        only: { months: 18 },
        rounded: { months: 18 },
        balanced: inDays,
    },
    month: {
        start: "2027-08-01T00:00:00.000Z",
        next: "2027-09-01T00:00:00.000Z",
        count: 19,
        nearest: 20,
        text: "in 20 months",
        smallest: { years: 1, months: 7 },
        largest: { months: 19, days: 18, ...clockRest },
        only: { months: 19 },
        rounded: { months: 17 },
        balanced: inDays,
    },
    week: {
        start: "2027-08-16T00:00:00.000Z",
        next: "2027-08-23T00:00:00.000Z",
        count: 85,
        nearest: 85,
        text: "in 85 weeks",
        smallest: { years: 1, months: 7, weeks: 2 },
        largest: { weeks: 85, ...clockRest },
        only: { weeks: 85 },
        rounded: { weeks: 72 },
        balanced: { weeks: 1, hours: 2 },
    },
    day: {
        start: "2027-08-19T00:00:00.000Z",
        next: "2027-08-20T00:00:00.000Z",
        count: 595,
        nearest: 596,
        text: "in 596 days",
        smallest: { years: 1, months: 7, days: 18 },
        largest: { days: 595, ...clockRest },
        only: { days: 595 },
        rounded: { days: 501 },
        balanced: inDays,
    },
    hour: {
        start: "2027-08-19T13:00:00.000Z",
        next: "2027-08-19T14:00:00.000Z",
        count: 14_293,
        nearest: 14_293,
        text: "in 14,293 hours",
        smallest: {
            years: 1,
            months: 7,
            days: 18,
            hours: elapsedIn(3_600_000),
        },
        largest: { hours: 14_293, minutes: 14, seconds: 15, milliseconds: 16 },
        only: { hours: elapsed / 3_600_000 },
        rounded: { hours: 12_013 },
        balanced: { hours: 170 },
    },
    minute: {
        start: "2027-08-19T13:14:00.000Z",
        next: "2027-08-19T13:15:00.000Z",
        count: 857_594,
        nearest: 857_594,
        text: "in 857,594 minutes",
        smallest: {
            years: 1,
            months: 7,
            days: 18,
            hours: 13,
            minutes: 855_016 / 60_000,
        },
        largest: { minutes: 857_594, seconds: 15, milliseconds: 16 },
        only: { minutes: elapsed / 60_000 },
        rounded: { minutes: 720_780 },
        balanced: { hours: 170 },
    },
    second: {
        start: "2027-08-19T13:14:15.000Z",
        next: "2027-08-19T13:14:16.000Z",
        count: 51_455_655,
        nearest: 51_455_655,
        text: "in 51,455,655 seconds",
        smallest: {
            years: 1,
            months: 7,
            days: 18,
            hours: 13,
            minutes: 14,
            seconds: 15.016,
        },
        largest: { seconds: 51_455_655, milliseconds: 16 },
        only: { seconds: elapsed / 1_000 },
        rounded: { seconds: 43_246_800 },
        balanced: { hours: 170 },
    },
    millisecond: {
        start: later,
        next: "2027-08-19T13:14:15.017Z",
        count: elapsed,
        nearest: elapsed,
        text: "51,455,655,016 milliseconds",
        smallest: { years: 1, months: 7, days: 18, ...clockRest },
        largest: { milliseconds: elapsed },
        only: { milliseconds: elapsed },
        rounded: { milliseconds: 43_246_800_000 },
        balanced: { hours: 170 },
    },
};

/** The hours of `later` past the last whole day, in units of `size`. */
function elapsedIn(size: number): number {
    return (elapsed % 86_400_000) / size;
}

describe("every unit is handled as that unit", () => {
    it.each(Object.entries(rows) as [TimeUnitType, RowType][])(
        "%s",
        (unit, row) => {
            const start = new Date(row.start);
            const next = new Date(row.next);
            const end = new Date(next.getTime() - 1);
            const isMillisecond = unit === "millisecond";
            const boundary = isMillisecond ? new Date(later) : next;
            const at = { date: later, unit, timeZone };
            const between = { later, earlier, timeZone };
            const interval = { start: earlier, end: later };
            const relative = { date: later, now: earlier, unit, timeZone };

            expect(startOfUnit(at)).toEqual(start);
            expect(endOfUnit(at)).toEqual(end);
            expect(roundToUnit({ ...at, mode: "down" })).toEqual(start);
            expect(roundToUnit({ ...at, mode: "up" })).toEqual(boundary);
            expect(
                getMillisecondsUntilNextUnit({ unit, now: later, timeZone }),
            ).toBe(next.getTime() - Date.parse(later));
            expect(
                isSameUnit({ first: start, second: end, unit, timeZone }),
            ).toBe(true);
            expect(
                isSameUnit({ first: start, second: next, unit, timeZone }),
            ).toBe(false);
            expect(
                removeDuplicateDates({
                    dates: [start, end, next],
                    unit,
                    timeZone,
                }),
            ).toEqual([start, next]);
            expect(
                listDatesInInterval({
                    start: later,
                    end: "2030-01-01",
                    step: { years: 1 },
                    alignToUnit: unit,
                    timeZone,
                })?.[0],
            ).toEqual(boundary);
            expect(
                bucketDatesByUnit({ dates: [later], unit, timeZone }),
            ).toEqual([{ start, end: next, items: [new Date(later)] }]);

            expect(differenceInUnit({ ...between, unit })).toBe(row.count);
            if (
                unit === "year" ||
                unit === "quarter" ||
                unit === "month" ||
                unit === "week" ||
                unit === "day"
            ) {
                expect(differenceInCalendarUnit({ ...between, unit })).toBe(
                    row.count,
                );
            }

            expect(
                differenceAsDuration({ ...between, smallestUnit: unit }),
            ).toEqual(row.smallest);
            expect(
                differenceAsDuration({ ...between, largestUnit: unit }),
            ).toEqual(row.largest);
            expect(
                differenceAsDuration({
                    ...between,
                    largestUnit: unit,
                    smallestUnit: unit,
                }),
            ).toEqual(row.only);
            expect(
                getIntervalDuration({
                    interval,
                    largestUnit: unit,
                    timeZone,
                }),
            ).toEqual(row.largest);
            expect(
                normalizeDuration({
                    duration: { milliseconds: elapsed },
                    largestUnit: unit,
                    relativeTo: earlier,
                    timeZone,
                }),
            ).toEqual(row.largest);
            expect(
                normalizeDuration({
                    duration: { hours: 170 },
                    largestUnit: unit,
                }),
            ).toEqual(row.balanced);
            expect(
                roundDuration({
                    duration: { days: 500, hours: 13 },
                    smallestUnit: unit,
                    relativeTo: earlier,
                    timeZone,
                }),
            ).toEqual(row.rounded);

            expect(getRelativeTimeParts(relative)).toEqual({
                value: row.nearest,
                unit,
            });
            expect(formatRelativeTime({ ...relative, locale: "en" })).toBe(
                row.text,
            );

            if (unit !== "year" && unit !== "quarter" && unit !== "month") {
                const length = { milliseconds: elapsed, largestUnit: unit };

                expect(millisecondsToDuration(length)).toEqual(row.largest);
                if (unit !== "week" && unit !== "day") {
                    expect(
                        millisecondsToDuration({
                            ...length,
                            smallestUnit: unit,
                        }),
                    ).toEqual(row.only);
                }
            }

            if (
                unit === "day" ||
                unit === "hour" ||
                unit === "minute" ||
                unit === "second"
            ) {
                const parts = getCountdownParts({
                    target: later,
                    now: earlier,
                    largestUnit: unit,
                });

                expect(parts?.[`${unit}s`]).toBe(row.count);
            }
        },
    );

    it("decade", () => {
        const at = { date: later, unit: "decade", timeZone } as const;
        const start = new Date("2020-01-01T00:00:00.000Z");
        const next = new Date("2030-01-01T00:00:00.000Z");

        expect(startOfUnit(at)).toEqual(start);
        expect(endOfUnit(at)).toEqual(new Date(next.getTime() - 1));
        expect(roundToUnit({ ...at, mode: "down" })).toEqual(start);
        expect(roundToUnit({ ...at, mode: "up" })).toEqual(next);
        expect(
            bucketDatesByUnit({ dates: [later], unit: "decade", timeZone }),
        ).toEqual([{ start, end: next, items: [new Date(later)] }]);
    });
});
