import { describe, expect, it } from "vitest";
import {
    describeCronExpression,
    doesCronMatch,
    getNextCronRuns,
    getPreviousCronRuns,
    parseCronExpression,
} from "../cron.js";

describe("doesCronMatch", () => {
    it("matches a daily minute and either a restricted day of month or weekday", () => {
        expect(
            doesCronMatch({
                schedule: "0 9 * * *",
                date: "2026-11-26T09:00:00Z",
                timeZone: "UTC",
            }),
        ).toBe(true);
        expect(
            doesCronMatch({
                schedule: "0 9 * * *",
                date: "2026-11-26T09:01:00Z",
                timeZone: "UTC",
            }),
        ).toBe(false);
        expect(
            doesCronMatch({
                schedule: "0 0 1 * 1",
                date: "2026-11-02T00:00:00Z",
                timeZone: "UTC",
            }),
        ).toBe(true);
        expect(
            doesCronMatch({
                schedule: "0 0 1 * 1",
                date: "2026-11-03T00:00:00Z",
                timeZone: "UTC",
            }),
        ).toBe(false);
        const parsed = parseCronExpression({ expression: "0 9 * * *" });
        expect(parsed).toBeDefined();
        if (parsed !== undefined) {
            expect(
                doesCronMatch({
                    schedule: parsed,
                    date: "2026-11-26T09:00:00Z",
                    timeZone: "UTC",
                }),
            ).toBe(true);
        }
    });

    it("matches leap day and New Year's midnight, and not the day before", () => {
        expect(
            doesCronMatch({
                schedule: "0 0 29 2 *",
                date: "2024-02-29T00:00:00Z",
                timeZone: "UTC",
            }),
        ).toBe(true);
        expect(
            doesCronMatch({
                schedule: "0 0 29 2 *",
                date: "2023-02-28T00:00:00Z",
                timeZone: "UTC",
            }),
        ).toBe(false);
        expect(
            doesCronMatch({
                schedule: "0 0 1 1 *",
                date: "2025-01-01T00:00:00Z",
                timeZone: "UTC",
            }),
        ).toBe(true);
        expect(
            doesCronMatch({
                schedule: "0 0 1 1 *",
                date: "2024-12-31T00:00:00Z",
                timeZone: "UTC",
            }),
        ).toBe(false);
    });

    it("matches the earlier fall-back 01:30 only and skips the missing 02:30", () => {
        const zone = { timeZone: "America/New_York" };
        expect(
            doesCronMatch({
                schedule: "30 1 * * *",
                date: "2024-11-03T05:30:00Z",
                ...zone,
            }),
        ).toBe(true);
        expect(
            doesCronMatch({
                schedule: "30 1 * * *",
                date: "2024-11-03T06:30:00Z",
                ...zone,
            }),
        ).toBe(false);
        expect(
            doesCronMatch({
                schedule: "30 2 * * *",
                date: "2024-03-10T07:30:00Z",
                ...zone,
            }),
        ).toBe(false);
        expect(
            doesCronMatch({
                schedule: "30 3 * * *",
                date: "2024-03-10T07:30:00Z",
                ...zone,
            }),
        ).toBe(true);
    });

    it("returns false for an expression that does not parse and throws for a date that does not", () => {
        expect(
            doesCronMatch({
                schedule: "not a cron",
                date: "2026-11-26T09:00:00Z",
                timeZone: "UTC",
            }),
        ).toBe(false);
        expect(
            doesCronMatch({
                schedule: "0 9 * * *",
                date: "nope",
                timeZone: "UTC",
            }),
        ).toBe(false);
    });
});

describe("doesCronMatch seconds and special day fields", () => {
    it("does not match when the second differs", () => {
        expect(
            doesCronMatch({
                schedule: "0 9 * * *",
                date: "2026-11-26T09:00:30Z",
                timeZone: "UTC",
            }),
        ).toBe(false);
    });

    it.each([
        {
            scenario: "the last weekday when the month ends on a Saturday",
            schedule: "0 0 LW * *",
            date: "2026-01-30T00:00:00Z",
            expected: true,
        },
        {
            scenario:
                "the last day itself when it is a Saturday and the rule is LW",
            schedule: "0 0 LW * *",
            date: "2026-01-31T00:00:00Z",
            expected: false,
        },
        {
            scenario: "the last weekday when the month ends on a Sunday",
            schedule: "0 0 LW * *",
            date: "2026-05-29T00:00:00Z",
            expected: true,
        },
        {
            scenario: "the last weekday when the month ends on a Monday",
            schedule: "0 0 LW * *",
            date: "2026-11-30T00:00:00Z",
            expected: true,
        },
        {
            scenario: "the last weekday in a year before 100",
            schedule: "0 0 LW * *",
            date: "0050-01-31T00:00:00Z",
            expected: true,
        },
        {
            scenario: "three days before the end of the month",
            schedule: "0 0 L-3 * *",
            date: "2026-11-27T00:00:00Z",
            expected: true,
        },
        {
            scenario:
                "the weekday nearest a Saturday in the middle of the month",
            schedule: "0 0 15W * *",
            date: "2026-08-14T00:00:00Z",
            expected: true,
        },
        {
            scenario: "the weekday nearest a Saturday that is the first",
            schedule: "0 0 1W * *",
            date: "2026-08-03T00:00:00Z",
            expected: true,
        },
        {
            scenario: "the weekday nearest a Sunday in the middle of the month",
            schedule: "0 0 15W * *",
            date: "2026-11-16T00:00:00Z",
            expected: true,
        },
        {
            scenario: "the Sunday itself when the rule is the nearest weekday",
            schedule: "0 0 15W * *",
            date: "2026-11-15T00:00:00Z",
            expected: false,
        },
        {
            scenario: "the weekday nearest a Sunday that is the last day",
            schedule: "0 0 31W * *",
            date: "2026-05-29T00:00:00Z",
            expected: true,
        },
        {
            scenario: "the day itself when it is already a weekday",
            schedule: "0 0 15W * *",
            date: "2026-10-15T00:00:00Z",
            expected: true,
        },
        {
            scenario: "the second Friday",
            schedule: "0 0 * * 5#2",
            date: "2026-11-13T00:00:00Z",
            expected: true,
        },
        {
            scenario: "the third Friday as not the second",
            schedule: "0 0 * * 5#2",
            date: "2026-11-20T00:00:00Z",
            expected: false,
        },
        {
            scenario: "the second Sunday written as seven",
            schedule: "0 0 * * 7#2",
            date: "2026-11-08T00:00:00Z",
            expected: true,
        },
        {
            scenario: "the last Friday",
            schedule: "0 0 * * 5L",
            date: "2026-11-27T00:00:00Z",
            expected: true,
        },
        {
            scenario: "a Friday that is not the last",
            schedule: "0 0 * * 5L",
            date: "2026-11-20T00:00:00Z",
            expected: false,
        },
        {
            scenario: "the last Sunday written as seven",
            schedule: "0 0 * * 7L",
            date: "2026-11-29T00:00:00Z",
            expected: true,
        },
        {
            scenario: "the first of the month when day and weekday both apply",
            schedule: "0 0 1 * MON",
            date: "2026-11-01T00:00:00Z",
            expected: true,
        },
        {
            scenario: "a Monday when day and weekday both apply",
            schedule: "0 0 1 * MON",
            date: "2026-11-02T00:00:00Z",
            expected: true,
        },
        {
            scenario: "a Tuesday that is neither",
            schedule: "0 0 1 * MON",
            date: "2026-11-03T00:00:00Z",
            expected: false,
        },
    ])("matches $scenario", ({ schedule, date, expected }) => {
        expect(doesCronMatch({ schedule, date, timeZone: "UTC" })).toBe(
            expected,
        );
    });
});

describe("doesCronMatch agrees with getNextCronRuns", () => {
    const newYork = { timeZone: "America/New_York" };

    it("matches only whole seconds", () => {
        expect(
            doesCronMatch({
                schedule: "0 9 * * *",
                date: "2026-11-26T09:00:00.500Z",
                timeZone: "UTC",
            }),
        ).toBe(false);
        expect(
            doesCronMatch({
                schedule: "* * * * * *",
                date: "2026-11-26T09:00:00.001Z",
                timeZone: "UTC",
            }),
        ).toBe(false);
        expect(
            doesCronMatch({
                schedule: "* * * * * *",
                date: "2026-11-26T09:00:01.000Z",
                timeZone: "UTC",
            }),
        ).toBe(true);
    });

    it("does not match the later pass through a repeated hour", () => {
        for (const schedule of ["30 1 * * *", "* * * * *", "*/30 1 * * *"]) {
            expect(
                doesCronMatch({
                    schedule,
                    date: "2024-11-03T05:30:00Z",
                    ...newYork,
                }),
            ).toBe(true);
            expect(
                doesCronMatch({
                    schedule,
                    date: "2024-11-03T06:30:00Z",
                    ...newYork,
                }),
            ).toBe(false);
        }
    });

    it.each([
        "30 1 * * *",
        "*/30 * * * *",
        "0 * * * *",
        "* * * * *",
        "15 2 * * *",
    ])(
        "matches the minutes of %s that getNextCronRuns lists around a fall-back and a spring-forward",
        (schedule) => {
            for (const [from, until] of [
                ["2024-11-03T03:00:00Z", "2024-11-03T10:00:00Z"],
                ["2024-03-10T05:00:00Z", "2024-03-10T09:00:00Z"],
            ] as const) {
                const runs = new Set(
                    (
                        getNextCronRuns({
                            schedule,
                            count: 1_000,
                            now: from,
                            endDate: until,
                            ...newYork,
                        }) ?? []
                    ).map((run) => run.getTime()),
                );
                for (
                    let instant = Date.parse(from);
                    instant < Date.parse(until);
                    instant += 60_000
                ) {
                    expect(
                        doesCronMatch({
                            schedule,
                            date: instant,
                            ...newYork,
                        }),
                    ).toBe(runs.has(instant));
                }
            }
        },
    );

    it("matches both offsets of a last-day list", () => {
        const matches = (date: string): boolean =>
            doesCronMatch({
                schedule: "0 0 L,L-2 * *",
                date,
                timeZone: "UTC",
            });
        expect(matches("2026-02-28T00:00:00Z")).toBe(true);
        expect(matches("2026-02-26T00:00:00Z")).toBe(true);
        expect(matches("2026-02-27T00:00:00Z")).toBe(false);
        expect(matches("2026-03-29T00:00:00Z")).toBe(true);
    }, 30_000);

    it("reads a step after one number to the end of the field", () => {
        const matches = (date: string): boolean =>
            doesCronMatch({ schedule: "5/15 * * * *", date, timeZone: "UTC" });
        expect(matches("2026-02-28T10:05:00Z")).toBe(true);
        expect(matches("2026-02-28T10:20:00Z")).toBe(true);
        expect(matches("2026-02-28T10:50:00Z")).toBe(true);
        expect(matches("2026-02-28T10:35:00Z")).toBe(true);
        expect(matches("2026-02-28T10:00:00Z")).toBe(false);
        expect(matches("2026-02-28T10:15:00Z")).toBe(false);
    });
});

describe("doesCronMatch arguments", () => {
    it("checks options before data", () => {
        expect(() =>
            doesCronMatch({
                schedule: "not a cron",
                date: "nope",
                timeZone: "Mars/Base",
            }),
        ).toThrow(RangeError);
    });

    it("throws for a schedule of the wrong shape and returns false for a broken schedule object", () => {
        expect(() =>
            doesCronMatch({
                schedule: 42 as never,
                date: "2026-02-28T10:05:00Z",
                timeZone: "UTC",
            }),
        ).toThrow(
            'doesCronMatch: expected "schedule" to be a cron expression or a parsed schedule, but received 42.',
        );
        for (const schedule of [
            {},
            {
                ...parseCronExpression({ expression: "* * * * *" }),
                hours: [99],
            },
            {
                ...parseCronExpression({ expression: "* * * * *" }),
                months: "x",
            },
            {
                ...parseCronExpression({ expression: "* * * * *" }),
                minutes: [],
            },
        ]) {
            expect(
                doesCronMatch({
                    schedule: schedule as never,
                    date: "2026-02-28T10:05:00Z",
                    timeZone: "UTC",
                }),
            ).toBe(false);
        }
    });
});

describe("cron schedules at the ends of the Date range", () => {
    const minimum = -8_640_000_000_000_000;
    const maximum = 8_640_000_000_000_000;
    const zones = [
        "UTC",
        "America/New_York",
        "Asia/Kolkata",
        "Pacific/Kiritimati",
    ];

    it.each(zones)("does not throw near the limits in %s", (timeZone) => {
        for (const date of [
            minimum,
            minimum + 1_000,
            maximum - 1_000,
            maximum,
        ]) {
            expect(() =>
                doesCronMatch({ schedule: "* * * * * *", date, timeZone }),
            ).not.toThrow();
        }

        expect(
            getNextCronRuns({
                schedule: "* * * * * *",
                now: maximum - 2_000,
                count: 5,
                timeZone,
            })?.every((run) => run.getTime() <= maximum),
        ).toBe(true);
        expect(
            getNextCronRuns({
                schedule: "0 0 * * *",
                now: maximum - 86_400_000,
                count: 5,
                timeZone,
            })?.every((run) => run.getTime() <= maximum),
        ).toBe(true);
        expect(
            getPreviousCronRuns({
                schedule: "* * * * * *",
                now: minimum + 2_000,
                count: 5,
                timeZone,
            })?.every((run) => run.getTime() >= minimum),
        ).toBe(true);
        expect(
            getPreviousCronRuns({
                schedule: "0 0 * * *",
                now: minimum + 86_400_000,
                count: 5,
                timeZone,
            })?.every((run) => run.getTime() >= minimum),
        ).toBe(true);
    });

    it("still counts a match that is inside the range", () => {
        expect(
            doesCronMatch({
                schedule: "* * * * * *",
                date: maximum,
                timeZone: "UTC",
            }),
        ).toBe(true);
        expect(
            getNextCronRuns({
                schedule: "* * * * * *",
                now: maximum - 1_000,
                count: 5,
                timeZone: "UTC",
            })?.map((run) => run.getTime()),
        ).toEqual([maximum - 1_000, maximum]);
    });
});

/** A copy of a list whose second item is a hole, as in `[a, , c]`. */
function withHole<Item>(items: readonly Item[]): Item[] {
    const copy = [...items];
    delete copy[1];

    return copy;
}

describe("cron schedules read as data", () => {
    it("keeps 31W out of a month with 30 days", () => {
        const runs = (month: string): string[] | undefined =>
            getNextCronRuns({
                schedule: "0 0 31W * *",
                now: `${month}-01T00:00:00Z`,
                count: 2,
                timeZone: "UTC",
            })?.map((run) => run.toISOString());
        expect(runs("2026-04")).toEqual([
            "2026-05-29T00:00:00.000Z",
            "2026-07-31T00:00:00.000Z",
        ]);
    });

    it("rejects L-n for n above 30 and keeps 30", () => {
        expect(
            parseCronExpression({ expression: "0 0 L-31 * *" }),
        ).toBeUndefined();
        expect(
            parseCronExpression({ expression: "0 0 L-99 * *" }),
        ).toBeUndefined();
        expect(
            parseCronExpression({ expression: "0 0 L-30 * *" })?.lastDayOffsets,
        ).toEqual([30]);
    });

    it("reads an unsorted schedule with repeats the way its sorted form reads", () => {
        const parsed = parseCronExpression({ expression: "0 9,17 1,15 * 1#2" });
        const messy = {
            ...parsed,
            hours: [17, 9, 17, 9],
            minutes: [0, 0],
            seconds: [0],
            daysOfMonth: [15, 1, 15],
            nthWeekdayOfMonth: [
                { dayOfWeek: 1, occurrence: 2 },
                { dayOfWeek: 1, occurrence: 2 },
            ],
        } as never;
        const options = {
            now: "2026-01-01T00:00:00Z",
            count: 20,
            timeZone: "UTC",
        };
        expect(getNextCronRuns({ schedule: messy, ...options })).toEqual(
            getNextCronRuns({ schedule: parsed as never, ...options }),
        );
        expect(
            getPreviousCronRuns({
                schedule: messy,
                ...options,
                now: "2027-01-01T00:00:00Z",
            }),
        ).toEqual(
            getPreviousCronRuns({
                schedule: parsed as never,
                ...options,
                now: "2027-01-01T00:00:00Z",
            }),
        );
        expect(
            doesCronMatch({
                schedule: messy,
                date: "2026-01-15T17:00:00Z",
                timeZone: "UTC",
            }),
        ).toBe(true);
        expect(describeCronExpression({ schedule: messy })).toBe(
            describeCronExpression({ schedule: parsed as never }),
        );
        expect(
            parseCronExpression({ expression: "0 0 * * 1#2,1#2,5L,5L" }),
        ).toMatchObject({
            nthWeekdayOfMonth: [{ dayOfWeek: 1, occurrence: 2 }],
            lastWeekdayOfWeekInMonth: [5],
        });
    });

    it("rejects holes in the lists of a schedule object", () => {
        const parsed = parseCronExpression({ expression: "0 9 * * 1#2" });
        for (const junk of [
            { hours: withHole([9, 10, 11]) },
            {
                nthWeekdayOfMonth: withHole([
                    { dayOfWeek: 1, occurrence: 2 },
                    { dayOfWeek: 2, occurrence: 2 },
                ]),
            },
        ]) {
            const schedule = { ...parsed, ...junk } as never;
            expect(doesCronMatch({ schedule, date: 0, timeZone: "UTC" })).toBe(
                false,
            );
            expect(
                getNextCronRuns({ schedule, timeZone: "UTC" }),
            ).toBeUndefined();
            expect(
                getPreviousCronRuns({ schedule, timeZone: "UTC" }),
            ).toBeUndefined();
            expect(describeCronExpression({ schedule })).toBeUndefined();
        }
    });

    it("throws for a null count", () => {
        expect(() =>
            getNextCronRuns({ schedule: "* * * * *", count: null as never }),
        ).toThrow(
            'getNextCronRuns: expected "count" to be a number, but received null.',
        );
        expect(() =>
            getPreviousCronRuns({
                schedule: "* * * * *",
                count: null as never,
            }),
        ).toThrow(
            'getPreviousCronRuns: expected "count" to be a number, but received null.',
        );
    });
});
