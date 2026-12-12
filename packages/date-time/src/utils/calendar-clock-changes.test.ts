import fc from "fast-check";
import { Temporal } from "temporal-polyfill";
import { describe, expect, it } from "vitest";
import { getNextCronRuns } from "../cron.js";
import {
    differenceInBusinessHours,
    getNextBusinessHoursStart,
    getNextOpeningTime,
    isOpenAt,
} from "../index.js";

const seed = 20_261_204;
const everyDay = [1, 2, 3, 4, 5, 6, 7] as const;
const minute = 60_000;

function iso(date: Date | undefined): string | undefined {
    return date?.toISOString();
}

describe("cron runs at a midnight that daylight saving repeats", () => {
    it("does not run again when the search starts after the first one", () => {
        // Havana repeats 00:00 to 01:00 on 2030-11-03: at 04:00Z and at 05:00Z.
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
});

describe("cron runs after a midnight that daylight saving skips", () => {
    it("runs at the real midnight of the next day in Havana", () => {
        // Midnight on 2030-03-10 does not exist, so that day starts at 01:00.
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
    });

    it("runs at the real midnight of the next day in Santiago", () => {
        // Midnight on 2027-09-05 does not exist.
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

    it("matches a minute-by-minute scan across clock changes", () => {
        const schedules = [
            { text: "0 0 * * *", minutes: [0], hours: [0] },
            { text: "30 2 * * *", minutes: [30], hours: [2] },
            { text: "30 1 * * *", minutes: [30], hours: [1] },
            { text: "*/15 0-1 * * *", minutes: [0, 15, 30, 45], hours: [0, 1] },
        ] as const;
        const transitions = [
            ["America/Havana", Date.UTC(2030, 2, 10)],
            ["America/Havana", Date.UTC(2030, 10, 3)],
            ["America/Santiago", Date.UTC(2027, 8, 5)],
            ["Africa/Cairo", Date.UTC(2027, 3, 30)],
            ["Asia/Beirut", Date.UTC(2027, 2, 28)],
            ["America/New_York", Date.UTC(2027, 10, 7)],
        ] as const;
        fc.assert(
            fc.property(
                fc.constantFrom(...transitions),
                fc.constantFrom(...schedules),
                fc.integer({ min: -24 * 60, max: 24 * 60 }),
                ([timeZone, around], schedule, offsetMinutes) => {
                    const start =
                        Math.floor((around + offsetMinutes * minute) / minute) *
                        minute;
                    const end = start + 3 * 24 * 60 * minute;
                    const seenWallTimes = new Set<string>();
                    const expected: string[] = [];
                    // Start early, so a repeat whose first pass is before `start` is known.
                    const scanStart = start - 3 * 60 * minute;
                    for (let at = scanStart; at < end; at += minute) {
                        const zoned =
                            Temporal.Instant.fromEpochMilliseconds(
                                at,
                            ).toZonedDateTimeISO(timeZone);
                        if (
                            !(schedule.minutes as readonly number[]).includes(
                                zoned.minute,
                            ) ||
                            !(schedule.hours as readonly number[]).includes(
                                zoned.hour,
                            )
                        ) {
                            continue;
                        }

                        const wallTime = zoned.toPlainDateTime().toString();
                        if (seenWallTimes.has(wallTime)) continue;
                        seenWallTimes.add(wallTime);
                        if (at >= start) {
                            expected.push(new Date(at).toISOString());
                        }
                    }

                    expect(
                        getNextCronRuns({
                            schedule: schedule.text,
                            now: new Date(start),
                            endDate: new Date(end),
                            timeZone,
                            count: 1000,
                        })?.map(iso),
                    ).toEqual(expected);
                },
            ),
            { seed, numRuns: 8 },
        );
    }, 30_000);
});

describe("business hours on a day with a clock change", () => {
    it("counts the 23 hours of a day that starts at 01:00", () => {
        // Cairo skips midnight on Friday 2027-04-30, so that Friday has 23 hours.
        expect(
            differenceInBusinessHours({
                earlier: "2027-04-29T10:00:00Z",
                later: "2027-05-02T17:45:00Z",
                timeZone: "Africa/Cairo",
                businessHours: [],
            }),
        ).toBe(35);
    });

    it("ends a window at the start of a gap that cuts it short", () => {
        // London skips 01:00 to 02:00 on 2026-03-29, so 00:00 to 01:30 holds one hour.
        expect(
            differenceInBusinessHours({
                earlier: "2026-03-29T00:00:00Z",
                later: "2026-03-29T03:00:00Z",
                timeZone: "Europe/London",
                businessHours: [{ start: "00:00", end: "01:30" }],
                workingDays: everyDay,
            }),
        ).toBe(1);
    });

    it("starts a window at the end of a gap that begins it", () => {
        // 01:30 to 03:00 on 2026-03-29 in London is 02:00 to 03:00 on the clock.
        expect(
            differenceInBusinessHours({
                earlier: "2026-03-29T00:00:00Z",
                later: "2026-03-29T06:00:00Z",
                timeZone: "Europe/London",
                businessHours: [{ start: "01:30", end: "03:00" }],
                workingDays: everyDay,
            }),
        ).toBe(1);
    });

    it("skips a window that the gap removes entirely", () => {
        // 00:00 to 00:45 does not exist on 2026-04-24 in Cairo.
        const calendar = {
            timeZone: "Africa/Cairo",
            businessHours: [{ start: "00:00", end: "00:45" }],
            workingDays: everyDay,
        };
        expect(
            differenceInBusinessHours({
                earlier: "2026-04-23T12:00:00Z",
                later: "2026-04-25T12:00:00Z",
                ...calendar,
            }),
        ).toBe(0.75);
        expect(
            iso(
                getNextBusinessHoursStart({
                    date: "2026-04-23T12:00:00Z",
                    ...calendar,
                }),
            ),
        ).toBe("2026-04-24T21:00:00.000Z");
    });

    it("matches a minute-by-minute scan across clock changes", () => {
        const windows = [
            [{ start: "00:00", end: "08:00" }],
            [{ start: "09:00", end: "17:00" }],
            [{ start: "22:00", end: "06:00" }],
            [],
        ] as const;
        const transitions = [
            ["America/Havana", Date.UTC(2026, 2, 8)],
            ["America/Santiago", Date.UTC(2026, 8, 6)],
            ["Africa/Cairo", Date.UTC(2027, 3, 30)],
            ["Asia/Beirut", Date.UTC(2026, 9, 25)],
            ["America/New_York", Date.UTC(2026, 10, 1)],
            ["Europe/London", Date.UTC(2026, 2, 29)],
        ] as const;
        const workingDaySets = [everyDay, [1, 2, 3, 4, 5], [6, 7]] as const;
        fc.assert(
            fc.property(
                fc.constantFrom(...transitions),
                fc.constantFrom(...windows),
                fc.constantFrom(...workingDaySets),
                fc.integer({ min: -36 * 4, max: 0 }),
                fc.integer({ min: 12 * 4, max: 72 * 4 }),
                ([timeZone, around], hours, workingDays, offset, length) => {
                    const earlier = around + offset * 15 * minute;
                    const later = earlier + length * 15 * minute;
                    const ranges = hours.map((range) => [
                        Number(range.start.slice(0, 2)) * 60,
                        Number(range.end.slice(0, 2)) * 60,
                    ]);
                    const isWorking = (at: number): boolean => {
                        const zoned =
                            Temporal.Instant.fromEpochMilliseconds(
                                at,
                            ).toZonedDateTimeISO(timeZone);
                        const clock = zoned.hour * 60 + zoned.minute;
                        const dayOf = (value: typeof zoned) =>
                            (workingDays as readonly number[]).includes(
                                value.dayOfWeek,
                            );
                        if (ranges.length === 0) return dayOf(zoned);

                        return ranges.some(([from, to]) => {
                            if (from! < to!) {
                                return (
                                    clock >= from! &&
                                    clock < to! &&
                                    dayOf(zoned)
                                );
                            }

                            return (
                                (clock >= from! && dayOf(zoned)) ||
                                (clock < to! &&
                                    dayOf(zoned) &&
                                    dayOf(zoned.subtract({ days: 1 })))
                            );
                        });
                    };
                    let workingMinutes = 0;
                    for (let at = earlier; at < later; at += minute) {
                        if (isWorking(at)) workingMinutes += 1;
                    }

                    expect(
                        differenceInBusinessHours({
                            earlier: new Date(earlier),
                            later: new Date(later),
                            timeZone,
                            businessHours: hours,
                            workingDays,
                        }),
                    ).toBeCloseTo(workingMinutes / 60, 9);
                },
            ),
            { seed, numRuns: 30 },
        );
    }, 30_000);
});

describe("opening hours on a day with a clock change", () => {
    it("opens at the next window the gap leaves, not at the end of the gap", () => {
        // Friday 2026-04-24 starts at 01:00 in Cairo, so its 00:00 to 00:45 window is gone.
        const schedule = {
            hours: {
                5: [
                    { start: "00:00", end: "00:45" },
                    { start: "23:00", end: "23:59" },
                ],
            },
        } as const;
        expect(
            iso(
                getNextOpeningTime({
                    date: "2026-04-23T00:00:00Z",
                    schedule,
                    timeZone: "Africa/Cairo",
                }),
            ),
        ).toBe("2026-04-24T20:00:00.000Z");
        expect(
            isOpenAt({
                date: "2026-04-23T22:10:00Z",
                schedule,
                timeZone: "Africa/Cairo",
            }),
        ).toBe(false);
    });
});
