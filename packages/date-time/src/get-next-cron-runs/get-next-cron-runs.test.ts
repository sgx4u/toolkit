import { describe, expect, it, vi } from "vitest";
import { parseCronExpression } from "../parse-cron-expression/parse-cron-expression.js";
import { getNextCronRuns } from "./get-next-cron-runs.js";

describe("getNextCronRuns", () => {
    it("returns the next run and includes an instant that matches now", () => {
        expect(
            (
                getNextCronRuns({
                    schedule: "0 9 * * *",
                    now: "2026-11-26T08:00:00Z",
                    timeZone: "UTC",
                }) ?? []
            ).map((date) => date.toISOString()),
        ).toEqual(["2026-11-26T09:00:00.000Z"]);
        const parsed = parseCronExpression("0 9 * * 1");
        expect(parsed).toBeDefined();
        if (parsed !== undefined) {
            expect(
                (
                    getNextCronRuns({
                        schedule: parsed,
                        now: "2026-11-26T08:00:00Z",
                        timeZone: "UTC",
                    }) ?? []
                ).map((date) => date.toISOString()),
            ).toEqual(["2026-11-30T09:00:00.000Z"]);
        }
        expect(
            getNextCronRuns({
                schedule: "0 9 * * *",
                now: "2026-11-26T09:00:00Z",
                timeZone: "UTC",
            })?.[0]?.toISOString(),
        ).toBe("2026-11-26T09:00:00.000Z");
        expect(
            getNextCronRuns({
                schedule: "0 9 * * 1-5",
                now: "2026-11-26T08:00:00Z",
                timeZone: "UTC",
                count: 2,
            })?.map((date) => date.toISOString()),
        ).toEqual(["2026-11-26T09:00:00.000Z", "2026-11-27T09:00:00.000Z"]);
        expect(
            getNextCronRuns({
                schedule: "@reboot",
                now: "2026-11-26T08:00:00Z",
                timeZone: "UTC",
            }),
        ).toBeUndefined();
        expect(
            getNextCronRuns({
                schedule: "0 9 * * *",
                now: "2026-11-26T08:00:00Z",
                timeZone: "UTC",
                endDate: "2026-11-26T09:00:00Z",
            }),
        ).toEqual([]);
    });

    it("accepts a bare schedule", () => {
        expect(getNextCronRuns("@reboot")).toBeUndefined();
    });

    it("rolls across New Year, stops before endDate, and finds a leap day", () => {
        expect(
            (
                getNextCronRuns({
                    schedule: "0 0 * * *",
                    now: "2026-12-30T12:00:00Z",
                    timeZone: "UTC",
                    count: 3,
                }) ?? []
            ).map((date) => date.toISOString()),
        ).toEqual([
            "2026-12-31T00:00:00.000Z",
            "2027-01-01T00:00:00.000Z",
            "2027-01-02T00:00:00.000Z",
        ]);
        expect(
            (
                getNextCronRuns({
                    schedule: "0 9 * * *",
                    now: "2026-11-26T08:00:00Z",
                    timeZone: "UTC",
                    count: 5,
                    endDate: "2026-11-28T09:00:00Z",
                }) ?? []
            ).map((date) => date.toISOString()),
        ).toEqual(["2026-11-26T09:00:00.000Z", "2026-11-27T09:00:00.000Z"]);
        expect(
            (
                getNextCronRuns({
                    schedule: "0 0 29 2 *",
                    now: "2024-02-28T12:00:00Z",
                    timeZone: "UTC",
                    count: 2,
                }) ?? []
            ).map((date) => date.toISOString()),
        ).toEqual(["2024-02-29T00:00:00.000Z", "2028-02-29T00:00:00.000Z"]);
    });

    it("skips a missing 02:00 and runs a repeated 01:30 only once", () => {
        expect(
            (
                getNextCronRuns({
                    schedule: "0 2 * * *",
                    now: "2026-03-07T12:00:00Z",
                    timeZone: "America/New_York",
                    count: 3,
                }) ?? []
            ).map((date) => date.toISOString()),
        ).toEqual([
            "2026-03-09T06:00:00.000Z",
            "2026-03-10T06:00:00.000Z",
            "2026-03-11T06:00:00.000Z",
        ]);
        expect(
            (
                getNextCronRuns({
                    schedule: "30 1 * * *",
                    now: "2026-10-31T12:00:00Z",
                    timeZone: "America/New_York",
                    count: 3,
                }) ?? []
            ).map((date) => date.toISOString()),
        ).toEqual([
            "2026-11-01T05:30:00.000Z",
            "2026-11-02T06:30:00.000Z",
            "2026-11-03T06:30:00.000Z",
        ]);
        expect(
            (
                getNextCronRuns({
                    schedule: "0 9 * * *",
                    now: "2026-11-26T03:00:00Z",
                    timeZone: "Asia/Kolkata",
                }) ?? []
            ).map((date) => date.toISOString()),
        ).toEqual(["2026-11-26T03:30:00.000Z"]);
    });

    it("returns undefined for an unparsed expression and for a bad count", () => {
        expect(
            getNextCronRuns({
                schedule: "not cron",
                now: "2026-11-26T08:00:00Z",
                timeZone: "UTC",
            }),
        ).toBeUndefined();
        expect(
            getNextCronRuns({
                schedule: "* * * * *",
                count: 0,
                now: "2026-01-01T00:00:00Z",
            }),
        ).toBeUndefined();
        expect(
            getNextCronRuns({
                schedule: "* * * * *",
                count: 1001,
                now: "2026-01-01T00:00:00Z",
            }),
        ).toBeUndefined();
        expect(
            getNextCronRuns({
                schedule: "* * * * *",
                count: 1.5,
                now: "2026-01-01T00:00:00Z",
            }),
        ).toBeUndefined();
        expect(
            getNextCronRuns({
                schedule: "* * * * *",
                timeZone: "Mars/Base",
            }),
        ).toBeUndefined();
    });
});

describe("getNextCronRuns system clock and invalid now", () => {
    it("starts from the system clock when now is omitted", () => {
        vi.useFakeTimers();
        vi.setSystemTime(new Date("2026-06-15T08:00:00Z"));
        try {
            expect(
                getNextCronRuns({
                    schedule: "0 9 * * *",
                    count: 1,
                    timeZone: "UTC",
                })?.[0]?.toISOString(),
            ).toBe("2026-06-15T09:00:00.000Z");
        } finally {
            vi.useRealTimers();
        }
    });

    it("returns undefined when now is not a date", () => {
        expect(
            getNextCronRuns({
                schedule: "0 9 * * *",
                now: "nope",
                timeZone: "UTC",
            }),
        ).toBeUndefined();
    });

    it("returns undefined when endDate is not a date", () => {
        expect(
            getNextCronRuns({
                schedule: "0 9 * * *",
                now: "2026-06-15T08:00:00Z",
                endDate: "nope",
                timeZone: "UTC",
            }),
        ).toBeUndefined();
    });
});

describe("getNextCronRuns boundaries, repeated hours, and unreachable schedules", () => {
    it("returns nothing when the matching start is not before the end date", () => {
        expect(
            getNextCronRuns({
                schedule: "0 9 * * *",
                now: "2026-06-15T09:00:00Z",
                endDate: "2026-06-15T09:00:00Z",
                timeZone: "UTC",
            }),
        ).toEqual([]);
    });

    it("runs once for a wall time that repeats when clocks go back", () => {
        expect(
            getNextCronRuns({
                schedule: "30 1 * * *",
                now: "2024-11-03T04:00:00Z",
                count: 2,
                timeZone: "America/New_York",
            })?.map((date) => date.toISOString()),
        ).toEqual(["2024-11-03T05:30:00.000Z", "2024-11-04T06:30:00.000Z"]);
    });

    it("skips the later repeat of a wall time for a schedule with several seconds", () => {
        expect(
            getNextCronRuns({
                schedule: "0,30 30 1 * * *",
                now: "2024-11-03T05:59:00Z",
                count: 2,
                timeZone: "America/New_York",
            })?.map((date) => date.toISOString()),
        ).toEqual(["2024-11-04T06:30:00.000Z", "2024-11-04T06:30:30.000Z"]);
    });

    it("walks forward second by second for a schedule that lists seconds", () => {
        expect(
            getNextCronRuns({
                schedule: "0,30 * * * * *",
                now: "2026-06-15T09:00:10Z",
                count: 2,
                timeZone: "UTC",
            })?.map((date) => date.toISOString()),
        ).toEqual(["2026-06-15T09:00:30.000Z", "2026-06-15T09:01:00.000Z"]);
    });

    it("returns nothing for a date that never exists", () => {
        expect(
            getNextCronRuns({
                schedule: "0 0 31 2 *",
                now: "2026-01-01T00:00:00Z",
                timeZone: "UTC",
            }),
        ).toEqual([]);
    });

    it("returns undefined for a schedule object with no months", () => {
        const parsed = parseCronExpression("0 0 * * *");
        expect(
            getNextCronRuns({
                schedule: { ...parsed!, months: [] },
                now: "2026-01-01T00:00:00Z",
                timeZone: "UTC",
            }),
        ).toBeUndefined();
    });
});

describe("getNextCronRuns schedules with a seconds field", () => {
    it("steps by whole seconds for an every-second schedule", () => {
        expect(
            getNextCronRuns({
                schedule: "* * * * * *",
                now: "2026-06-15T09:00:00Z",
                count: 3,
                timeZone: "UTC",
            })?.map((date) => date.toISOString()),
        ).toEqual([
            "2026-06-15T09:00:00.000Z",
            "2026-06-15T09:00:01.000Z",
            "2026-06-15T09:00:02.000Z",
        ]);
    });
});

describe("getNextCronRuns when now is inside the later repeat of a fall-back hour", () => {
    const timeZone = "America/New_York";
    const insideLaterRepeat = "2024-11-03T06:00:00Z";

    it.each([
        {
            scenario: "a daily schedule",
            schedule: "30 1 * * *",
            expected: ["2024-11-04T06:30:00.000Z", "2024-11-05T06:30:00.000Z"],
        },
        {
            scenario: "an every-minute schedule",
            schedule: "* * * * *",
            expected: ["2024-11-03T07:00:00.000Z", "2024-11-03T07:01:00.000Z"],
        },
        {
            scenario: "a schedule with seconds",
            schedule: "*/20 * * * * *",
            expected: ["2024-11-03T07:00:00.000Z", "2024-11-03T07:00:20.000Z"],
        },
    ])(
        "never returns a run before now for $scenario",
        ({ schedule, expected }) => {
            expect(
                getNextCronRuns({
                    schedule,
                    now: insideLaterRepeat,
                    count: 2,
                    timeZone,
                })?.map((date) => date.toISOString()),
            ).toEqual(expected);
        },
    );

    it("finds runs after the repeated hour for a schedule with several seconds", () => {
        expect(
            getNextCronRuns({
                schedule: "0,30 * * * * *",
                now: "2024-11-03T05:59:50Z",
                count: 3,
                timeZone,
            })?.map((date) => date.toISOString()),
        ).toEqual([
            "2024-11-03T07:00:00.000Z",
            "2024-11-03T07:00:30.000Z",
            "2024-11-03T07:01:00.000Z",
        ]);
    });
});

describe("getNextCronRuns with both a day of the month and a weekday", () => {
    it("runs on either the first of the month or a Monday", () => {
        expect(
            getNextCronRuns({
                schedule: "0 0 1 * MON",
                now: "2026-11-01T12:00:00Z",
                count: 3,
                timeZone: "UTC",
            })?.map((date) => date.toISOString()),
        ).toEqual([
            "2026-11-02T00:00:00.000Z",
            "2026-11-09T00:00:00.000Z",
            "2026-11-16T00:00:00.000Z",
        ]);
    });
});

describe("getNextCronRuns when now has a fractional second", () => {
    it("includes a run exactly at now", () => {
        expect(
            getNextCronRuns({
                schedule: "*/15 * * * *",
                now: "2026-11-20T21:00:00.000Z",
                count: 2,
                timeZone: "UTC",
            })?.map((date) => date.toISOString()),
        ).toEqual(["2026-11-20T21:00:00.000Z", "2026-11-20T21:15:00.000Z"]);
    });

    it("starts at the next run when the run of this second already passed", () => {
        expect(
            getNextCronRuns({
                schedule: "*/15 * * * *",
                now: "2026-11-20T21:00:00.344Z",
                count: 2,
                timeZone: "UTC",
            })?.map((date) => date.toISOString()),
        ).toEqual(["2026-11-20T21:15:00.000Z", "2026-11-20T21:30:00.000Z"]);
    });
});

describe("getNextCronRuns around repeated and skipped wall times", () => {
    const iso = (runs: Date[] | undefined): string[] | undefined =>
        runs?.map((run) => run.toISOString());

    it.each([
        {
            zone: "America/New_York",
            now: "2024-11-03T05:59:49Z",
            expected: ["2024-11-03T07:00:48.000Z", "2024-11-03T07:01:48.000Z"],
        },
        {
            zone: "Europe/London",
            now: "2024-10-27T00:59:49Z",
            expected: ["2024-10-27T02:00:48.000Z", "2024-10-27T02:01:48.000Z"],
        },
    ])(
        "finds the runs after the repeated hour in $zone",
        ({ zone, now, expected }) => {
            expect(
                iso(
                    getNextCronRuns({
                        schedule: "48 * * * * *",
                        now,
                        count: 2,
                        timeZone: zone,
                    }),
                ),
            ).toEqual(expected);
        },
    );

    it("keeps a day whose gap starts at 00:01", () => {
        expect(
            iso(
                getNextCronRuns({
                    schedule: "30 1 * * *",
                    now: "2010-03-25T22:01:00Z",
                    count: 2,
                    timeZone: "Asia/Gaza",
                }),
            ),
        ).toEqual(["2010-03-25T23:30:00.000Z", "2010-03-26T22:30:00.000Z"]);
    });
});

describe("getNextCronRuns with a schedule object", () => {
    const schedule = parseCronExpression("0 0 * * *");
    const runs = (parts: object): string[] | undefined =>
        schedule &&
        getNextCronRuns({
            schedule: { ...schedule, ...parts },
            now: "2026-01-01T09:00:00Z",
            count: 3,
            timeZone: "UTC",
        })?.map((run) => run.toISOString().slice(0, 10));

    it("sorts two occurrences of one weekday", () => {
        expect(
            runs({
                nthWeekdayOfMonth: [
                    { dayOfWeek: 1, occurrence: 3 },
                    { dayOfWeek: 1, occurrence: 1 },
                ],
            }),
        ).toEqual(["2026-01-05", "2026-01-19", "2026-02-02"]);
    });

    it("reads the weekday nearest to a day and rejects a day past 31", () => {
        expect(runs({ nearestWeekdayToDay: 15 })).toEqual([
            "2026-01-15",
            "2026-02-16",
            "2026-03-16",
        ]);
        expect(runs({ nearestWeekdayToDay: 40 })).toBeUndefined();
    });
});

describe("getNextCronRuns input is not mutated", () => {
    it("does not change a frozen arguments object or a Date", () => {
        const now = new Date("2026-11-26T08:00:00Z");
        const time = now.getTime();
        const input = Object.freeze({
            schedule: "0 9 * * *",
            now,
            timeZone: "UTC",
        });
        expect(getNextCronRuns(input)?.[0]?.toISOString()).toBe(
            "2026-11-26T09:00:00.000Z",
        );
        expect(now.getTime()).toBe(time);
    });

    it("returns the runs inside the 400-year search when count asks for more", () => {
        const runs = getNextCronRuns({
            schedule: "0 0 1 1 *",
            now: "2026-01-01T00:00:00Z",
            timeZone: "UTC",
            count: 1000,
        });
        expect(runs).toHaveLength(401);
    });
});

describe("getNextCronRuns with a step over * as the day of the month", () => {
    it("runs only on the odd days that are Mondays", () => {
        expect(
            getNextCronRuns({
                schedule: "0 0 */2 * 1",
                now: "2027-01-01T00:00:00Z",
                count: 3,
                timeZone: "UTC",
            })?.map((run) => run.toISOString().slice(0, 10)),
        ).toEqual(["2027-01-11", "2027-01-25", "2027-02-01"]);
    });
});
