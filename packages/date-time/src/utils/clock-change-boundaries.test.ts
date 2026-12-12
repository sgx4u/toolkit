import fc from "fast-check";
import { Temporal } from "temporal-polyfill";
import { describe, expect, it } from "vitest";
import {
    addDuration,
    createDate,
    differenceAsDuration,
    differenceInUnit,
    endOfUnit,
    getMillisecondsUntilNextUnit,
    getNextWeekday,
    isSameUnit,
    listDatesInInterval,
    roundToUnit,
    startOfUnit,
} from "../index.js";

const seed = 20_261_203;

/** Zones whose clocks change at or near midnight, or by a fraction of an hour. */
const zones = [
    "America/Havana",
    "America/Sao_Paulo",
    "America/Asuncion",
    "Asia/Beirut",
    "Africa/Cairo",
    "Africa/Casablanca",
    "Asia/Kathmandu",
    "Australia/Lord_Howe",
    "America/St_Johns",
    "America/New_York",
    "Europe/Dublin",
    "Pacific/Apia",
] as const;

function zoned(epochMilliseconds: number, timeZone: string) {
    return Temporal.Instant.fromEpochMilliseconds(
        epochMilliseconds,
    ).toZonedDateTimeISO(timeZone);
}

function iso(date: Date | undefined): string | undefined {
    return date?.toISOString();
}

describe("a day that starts after, or begins twice, at midnight", () => {
    it("ends the day at the next midnight when midnight was skipped", () => {
        // Sao Paulo skipped 00:00-01:00 on 1991-10-20, so the day began at 01:00.
        expect(
            iso(
                endOfUnit({
                    date: "1991-10-20T03:17:00Z",
                    unit: "day",
                    timeZone: "America/Sao_Paulo",
                }),
            ),
        ).toBe("1991-10-21T01:59:59.999Z");
        // Cairo skipped midnight on 2027-04-30, the last Friday of April.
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
    });

    it("ends a month, quarter, and year at midnight when its first midnight was skipped", () => {
        // Kathmandu moved from +05:30 to +05:45 at 1986-01-01 00:00 local.
        for (const [unit, end] of [
            ["year", "1986-12-31T18:14:59.999Z"],
            ["quarter", "1986-03-31T18:14:59.999Z"],
            ["month", "1986-01-31T18:14:59.999Z"],
        ] as const) {
            expect(
                iso(
                    endOfUnit({
                        date: "1985-12-31T18:54:00Z",
                        unit,
                        timeZone: "Asia/Kathmandu",
                    }),
                ),
            ).toBe(end);
        }
    });

    it("starts a day, month, and the next day at the first midnight when midnight repeats", () => {
        // Havana repeated 00:00-01:00 on 2026-11-01, so that day is 25 hours.
        const timeZone = "America/Havana";
        for (const date of [
            "2026-11-01T04:30:00Z",
            "2026-11-01T05:30:00Z",
            "2026-11-01T14:00:00Z",
        ]) {
            expect(iso(startOfUnit({ date, unit: "day", timeZone }))).toBe(
                "2026-11-01T04:00:00.000Z",
            );
            expect(iso(endOfUnit({ date, unit: "day", timeZone }))).toBe(
                "2026-11-02T04:59:59.999Z",
            );
            expect(iso(startOfUnit({ date, unit: "month", timeZone }))).toBe(
                "2026-11-01T04:00:00.000Z",
            );
        }
        expect(
            isSameUnit({
                first: "2026-11-01T04:30:00Z",
                second: "2026-11-01T14:00:00Z",
                unit: "day",
                timeZone,
            }),
        ).toBe(true);
    });

    it("ends the day after the date when the clock falls back over midnight", () => {
        // At 02:31Z, St. John's went from 00:01 on 1987-10-25 back to 23:01 on 1987-10-24.
        const timeZone = "America/St_Johns";
        const date = "1987-10-25T02:31:00Z";
        expect(iso(endOfUnit({ date, unit: "day", timeZone }))).toBe(
            "1987-10-25T03:29:59.999Z",
        );
        expect(
            getMillisecondsUntilNextUnit({ now: date, unit: "day", timeZone }),
        ).toBe(59 * 60_000);
        expect(
            iso(roundToUnit({ date, unit: "day", mode: "up", timeZone })),
        ).toBe("1987-10-25T03:30:00.000Z");
    });
});

describe("rounding to an hour or minute across a clock change", () => {
    it.each([
        {
            scenario: "after spring forward in New York",
            date: "2024-03-10T19:20:00Z",
            timeZone: "America/New_York",
            down: "2024-03-10T19:00:00.000Z",
            nearest: "2024-03-10T19:00:00.000Z",
            up: "2024-03-10T20:00:00.000Z",
        },
        {
            scenario: "after fall back in New York",
            date: "2024-11-03T19:20:00Z",
            timeZone: "America/New_York",
            down: "2024-11-03T19:00:00.000Z",
            nearest: "2024-11-03T19:00:00.000Z",
            up: "2024-11-03T20:00:00.000Z",
        },
        {
            scenario: "in the second pass through a repeated hour",
            date: "2024-11-03T06:20:00Z",
            timeZone: "America/New_York",
            down: "2024-11-03T06:00:00.000Z",
            nearest: "2024-11-03T06:00:00.000Z",
            up: "2024-11-03T07:00:00.000Z",
        },
        {
            scenario: "before an hour that daylight saving skips",
            date: "2024-03-10T06:50:00Z",
            timeZone: "America/New_York",
            down: "2024-03-10T06:00:00.000Z",
            nearest: "2024-03-10T07:00:00.000Z",
            up: "2024-03-10T07:00:00.000Z",
        },
        {
            scenario: "in a half-hour zone after its change",
            date: "2000-04-03T00:22:02.714Z",
            timeZone: "America/St_Johns",
            down: "2000-04-02T23:30:00.000Z",
            nearest: "2000-04-03T00:30:00.000Z",
            up: "2000-04-03T00:30:00.000Z",
        },
    ] as const)(
        "rounds an hour $scenario",
        ({ date, timeZone, down, nearest, up }) => {
            for (const [mode, expected] of [
                ["down", down],
                ["nearest", nearest],
                ["up", up],
            ] as const) {
                expect(
                    iso(roundToUnit({ date, unit: "hour", mode, timeZone })),
                ).toBe(expected);
            }
        },
    );

    it("rounds a quarter hour after a clock change", () => {
        expect(
            iso(
                roundToUnit({
                    date: "2024-03-10T19:20:00Z",
                    unit: "minute",
                    increment: 15,
                    mode: "down",
                    timeZone: "America/New_York",
                }),
            ),
        ).toBe("2024-03-10T19:15:00.000Z");
    });
});

describe("against Temporal near clock changes", () => {
    /** An instant within a day of a transition in a zone from the list. */
    const nearTransition = fc
        .record({
            zone: fc.constantFrom(...zones),
            start: fc.integer({
                min: Date.UTC(1970, 0, 1),
                max: Date.UTC(2060, 0, 1),
            }),
            offset: fc.integer({ min: -90, max: 90 }),
            step: fc.constantFrom(1, 10, 60),
        })
        .map(({ zone, start, offset, step }) => {
            const next = zoned(start, zone).getTimeZoneTransition("next");
            const base = next?.epochMilliseconds ?? start;
            return { zone, at: base + offset * step * 60_000 };
        });

    /**
     * When the clock falls back over midnight, the day before comes back, and
     * the next day starts for good at the second midnight.
     */
    function finalStart(firstStart: ReturnType<typeof zoned>): number {
        const second = firstStart
            .toPlainDateTime()
            .toZonedDateTime(firstStart.timeZoneId, {
                disambiguation: "later",
            });
        const before = zoned(
            second.epochMilliseconds - 1,
            firstStart.timeZoneId,
        ).toPlainDate();
        return Temporal.PlainDate.compare(before, firstStart.toPlainDate()) < 0
            ? second.epochMilliseconds
            : firstStart.epochMilliseconds;
    }

    it("starts and ends a day, month, and year where Temporal does", () => {
        fc.assert(
            fc.property(nearTransition, ({ zone, at }) => {
                const z = zoned(at, zone);
                const starts = {
                    day: z.startOfDay(),
                    month: z.with({ day: 1 }).startOfDay(),
                    year: z.with({ month: 1, day: 1 }).startOfDay(),
                };
                const nextStarts = {
                    day: z.add({ days: 1 }).startOfDay(),
                    month: z.with({ day: 1 }).add({ months: 1 }).startOfDay(),
                    year: z
                        .with({ month: 1, day: 1 })
                        .add({ years: 1 })
                        .startOfDay(),
                };
                for (const unit of ["day", "month", "year"] as const) {
                    const date = new Date(at);
                    expect(
                        startOfUnit({ date, unit, timeZone: zone })?.getTime(),
                    ).toBe(starts[unit].epochMilliseconds);
                    expect(
                        endOfUnit({ date, unit, timeZone: zone })?.getTime(),
                    ).toBe(finalStart(nextStarts[unit]) - 1);
                }
            }),
            { numRuns: 80, seed },
        );
    }, 30_000);

    it("rounds to a day, hour, and minute where Temporal does", () => {
        fc.assert(
            fc.property(nearTransition, ({ zone, at }) => {
                const z = zoned(at, zone);
                const lower = z.startOfDay().epochMilliseconds;
                const nextDay = z.add({ days: 1 }).startOfDay();
                const upper = finalStart(nextDay);
                const isSplit = upper !== nextDay.epochMilliseconds;
                const splitDay = {
                    down: lower,
                    up: at === lower ? lower : upper,
                    nearest: at < (lower + upper) / 2 ? lower : upper,
                };
                for (const unit of ["day", "hour", "minute"] as const) {
                    for (const [mode, roundingMode] of [
                        ["down", "floor"],
                        ["up", "ceil"],
                        ["nearest", "halfExpand"],
                    ] as const) {
                        expect(
                            roundToUnit({
                                date: new Date(at),
                                unit,
                                mode,
                                timeZone: zone,
                            })?.getTime(),
                        ).toBe(
                            unit === "day" && isSplit
                                ? splitDay[mode]
                                : z.round({ smallestUnit: unit, roundingMode })
                                      .epochMilliseconds,
                        );
                    }
                }
            }),
            { numRuns: 80, seed },
        );
    }, 30_000);
});

describe("a unit that a clock change makes longer, shorter, or split", () => {
    it.each([
        {
            scenario: "a 90-minute hour in Lord Howe",
            date: "2024-04-06T14:10:00Z",
            unit: "hour",
            timeZone: "Australia/Lord_Howe",
            start: "2024-04-06T14:00:00.000Z",
            end: "2024-04-06T15:29:59.999Z",
        },
        {
            scenario: "a 30-minute hour in Lord Howe",
            date: "2024-10-05T15:40:00Z",
            unit: "hour",
            timeZone: "Australia/Lord_Howe",
            start: "2024-10-05T15:30:00.000Z",
            end: "2024-10-05T15:59:59.999Z",
        },
        {
            scenario: "the first of two one-o'clock hours in New York",
            date: "2024-11-03T05:30:00Z",
            unit: "hour",
            timeZone: "America/New_York",
            start: "2024-11-03T05:00:00.000Z",
            end: "2024-11-03T05:59:59.999Z",
        },
        {
            scenario: "the second of two one-o'clock hours in New York",
            date: "2024-11-03T06:30:00Z",
            unit: "hour",
            timeZone: "America/New_York",
            start: "2024-11-03T06:00:00.000Z",
            end: "2024-11-03T06:59:59.999Z",
        },
        {
            scenario: "a day St. John's leaves for a minute and enters again",
            date: "2006-10-28T14:00:00Z",
            unit: "day",
            timeZone: "America/St_Johns",
            start: "2006-10-28T02:30:00.000Z",
            end: "2006-10-29T03:29:59.999Z",
        },
        {
            scenario: "a day that Toronto began at 00:30",
            date: "1919-03-31T14:00:00Z",
            unit: "day",
            timeZone: "America/Toronto",
            start: "1919-03-31T04:30:00.000Z",
            end: "1919-04-01T03:59:59.999Z",
        },
    ] as const)("finds the ends of $scenario", (example) => {
        const { date, unit, timeZone, start, end } = example;
        expect(iso(startOfUnit({ date, unit, timeZone }))).toBe(start);
        expect(iso(endOfUnit({ date, unit, timeZone }))).toBe(end);
    });

    it("waits out the real length of the hour", () => {
        expect(
            getMillisecondsUntilNextUnit({
                unit: "hour",
                now: "2024-04-06T14:10:00Z",
                timeZone: "Australia/Lord_Howe",
            }),
        ).toBe(80 * 60_000);
    });

    it("starts the next weekday at the first instant of a day without midnight", () => {
        expect(
            iso(
                getNextWeekday({
                    date: "1919-03-29T14:00:00Z",
                    weekday: 1,
                    timeZone: "America/Toronto",
                }),
            ),
        ).toBe("1919-03-31T04:30:00.000Z");
    });
});

describe("stepping through clock changes", () => {
    it("returns to the starting hour on the day after a skipped time", () => {
        // Sao Paulo skipped 00:00-01:00 on 2017-10-15.
        const timeZone = "America/Sao_Paulo";
        expect(
            listDatesInInterval({
                start: "2017-10-14",
                end: "2017-10-18",
                timeZone,
            })?.map(iso),
        ).toEqual([
            "2017-10-14T03:00:00.000Z",
            "2017-10-15T03:00:00.000Z",
            "2017-10-16T02:00:00.000Z",
            "2017-10-17T02:00:00.000Z",
        ]);
        expect(
            listDatesInInterval({
                start: "2017-10-14T12:00:00Z",
                end: "2017-10-18T00:00:00Z",
                alignToUnit: "day",
                timeZone,
            })?.map(iso),
        ).toEqual([
            "2017-10-15T03:00:00.000Z",
            "2017-10-16T02:00:00.000Z",
            "2017-10-17T02:00:00.000Z",
        ]);
    });

    it("lists a day that a zone skipped only once", () => {
        // Apia had no 2011-12-30.
        expect(
            listDatesInInterval({
                start: "2011-12-29",
                end: "2012-01-02",
                timeZone: "Pacific/Apia",
            })?.map(iso),
        ).toEqual([
            "2011-12-29T10:00:00.000Z",
            "2011-12-30T10:00:00.000Z",
            "2011-12-31T10:00:00.000Z",
        ]);
    });
});

describe("against Temporal at every offset change", () => {
    const manyZones = [
        ...zones,
        "America/Goose_Bay",
        "America/Juneau",
        "America/Toronto",
        "Antarctica/Troll",
        "Asia/Manila",
        "Africa/Monrovia",
    ];
    const changes = manyZones.flatMap((timeZone) => {
        const instants: { timeZone: string; instant: number }[] = [];
        let next = zoned(Date.UTC(1850, 0, 1), timeZone);
        for (;;) {
            const change = next.getTimeZoneTransition("next");
            if (change === null || change.year > 2030) return instants;
            instants.push({ timeZone, instant: change.epochMilliseconds });
            next = change;
        }
    });

    it("resolves wall times, adds durations, and measures them back", () => {
        fc.assert(
            fc.property(
                fc.constantFrom(...changes),
                fc.integer({ min: -100_000_000, max: 100_000_000 }),
                fc.integer({ min: -40_000_000_000, max: 40_000_000_000 }),
                fc.constantFrom("earlier", "later", "compatible"),
                ({ timeZone, instant }, distance, span, disambiguation) => {
                    const date = new Date(instant + distance);
                    const expected = zoned(date.getTime(), timeZone);
                    const wallTime = expected
                        .toPlainDateTime()
                        .add({ minutes: 30 });
                    const { year, month, day, hour, minute } = wallTime;
                    const { second, millisecond } = wallTime;
                    expect(
                        createDate({
                            year,
                            month,
                            day,
                            hour,
                            minute,
                            second,
                            millisecond,
                            timeZone,
                            disambiguation,
                        })?.getTime(),
                    ).toBe(
                        wallTime.toZonedDateTime(timeZone, { disambiguation })
                            .epochMilliseconds,
                    );

                    const sign = span < 0 ? -1 : 1;
                    const duration = {
                        months: sign,
                        days: 3 * sign,
                        hours: 7 * sign,
                    };
                    expect(
                        addDuration({ date, duration, timeZone })?.getTime(),
                    ).toBe(expected.add(duration).epochMilliseconds);

                    const later = new Date(date.getTime() + span);
                    const measured = differenceAsDuration({
                        later,
                        earlier: date,
                        timeZone,
                    });
                    expect(
                        addDuration({
                            date,
                            duration: measured ?? {},
                            timeZone,
                        }),
                    ).toEqual(later);
                },
            ),
            { numRuns: 400, seed },
        );
        // The Temporal polyfill is slow on a busy CI runner.
    }, 30_000);
});

describe("differences that run backward or span the whole calendar", () => {
    it("counts a negative difference from the earlier argument", () => {
        const dates = {
            later: "2024-02-29T00:00:00Z",
            earlier: "2024-03-31T00:00:00Z",
            timeZone: "UTC",
        };
        expect(differenceAsDuration(dates)).toEqual({ months: -1 });
        expect(differenceInUnit({ ...dates, unit: "month" })).toBe(-1);
        expect(
            differenceInUnit({
                ...dates,
                later: "2024-03-15T00:00:00Z",
                unit: "month",
                rounding: "floor",
            }),
        ).toBe(-1);
        expect(
            differenceInUnit({
                ...dates,
                later: "2024-03-15T00:00:00Z",
                unit: "month",
                rounding: "ceil",
            }),
        ).toBe(0);
    });

    it("uses weeks only when a unit asks for them", () => {
        const dates = {
            earlier: "2026-01-01T00:00:00Z",
            later: "2026-02-20T00:00:00Z",
            timeZone: "UTC",
        };
        expect(differenceAsDuration(dates)).toEqual({ months: 1, days: 19 });
        expect(differenceAsDuration({ ...dates, largestUnit: "week" })).toEqual(
            { weeks: 7, days: 1 },
        );
        expect(
            differenceAsDuration({ ...dates, smallestUnit: "week" }),
        ).toEqual({ months: 1, weeks: 2 });
    });
});
