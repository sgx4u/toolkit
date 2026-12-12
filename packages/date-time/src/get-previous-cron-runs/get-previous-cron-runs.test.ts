import { describe, expect, it, vi } from "vitest";
import {
    getNextCronRuns,
    getPreviousCronRuns,
    parseCronExpression,
} from "../cron.js";
import { getLocalTimeZone } from "../index.js";

describe("getPreviousCronRuns", () => {
    it("returns the 09:00 run earlier the same day", () => {
        expect(
            (getPreviousCronRuns({
                schedule: "0 9 * * *",
                now: "2026-11-26T10:00:00Z",
                timeZone: "UTC",
            }) ?? [])[0]?.toISOString(),
        ).toBe("2026-11-26T09:00:00.000Z");
    });

    it("excludes a run at now or at startDate and skips the weekend", () => {
        expect(
            (getPreviousCronRuns({
                schedule: "0 9 * * *",
                now: "2026-11-26T09:00:00.000Z",
                timeZone: "UTC",
            }) ?? [])[0]?.toISOString(),
        ).toBe("2026-11-25T09:00:00.000Z");
        expect(
            (getPreviousCronRuns({
                schedule: "0 9 * * 1-5",
                now: "2026-11-30T08:00:00Z",
                timeZone: "UTC",
            }) ?? [])[0]?.toISOString(),
        ).toBe("2026-11-27T09:00:00.000Z");
        expect(
            (
                getPreviousCronRuns({
                    schedule: "0 9 * * *",
                    now: "2026-11-26T10:00:00Z",
                    timeZone: "UTC",
                    count: 2,
                }) ?? []
            ).map((run) => run.toISOString()),
        ).toEqual(["2026-11-26T09:00:00.000Z", "2026-11-25T09:00:00.000Z"]);
        expect(
            getPreviousCronRuns({
                schedule: "0 9 * * *",
                now: "2026-11-26T10:00:00Z",
                timeZone: "UTC",
                startDate: "2026-11-26T09:00:00.000Z",
            }),
        ).toEqual([]);
        expect(
            getPreviousCronRuns({
                schedule: "not a cron",
                now: "2026-11-26T10:00:00Z",
            }),
        ).toBeUndefined();
        expect(
            getPreviousCronRuns({
                schedule: "@reboot",
                now: "2026-11-26T10:00:00Z",
            }),
        ).toBeUndefined();
    });

    it("rejects a count outside 1 through 1000", () => {
        expect(() =>
            getPreviousCronRuns({
                schedule: "0 9 * * *",
                now: "2026-11-26T10:00:00Z",
                count: 0,
            }),
        ).toThrow(RangeError);
        expect(() =>
            getPreviousCronRuns({
                schedule: "0 9 * * *",
                now: "2026-11-26T10:00:00Z",
                count: 0,
            }),
        ).toThrow('"count"');
        expect(() =>
            getPreviousCronRuns({
                schedule: "0 9 * * *",
                now: "2026-11-26T10:00:00Z",
                count: 1001,
            }),
        ).toThrow('"count"');
        expect(() =>
            getPreviousCronRuns({
                schedule: "0 9 * * *",
                now: "2026-11-26T10:00:00Z",
                count: "1" as never,
            }),
        ).toThrow(TypeError);
        expect(() =>
            getPreviousCronRuns({
                schedule: "0 9 * * *",
                now: "2026-11-26T10:00:00Z",
                count: "1" as never,
            }),
        ).toThrow('"count"');
    });

    it("defaults count to 1 and timeZone to the system zone", () => {
        const now = "2026-11-26T10:00:00Z";
        expect(
            (getPreviousCronRuns({ schedule: "0 9 * * *", now }) ?? []).map(
                (run) => run.toISOString(),
            ),
        ).toEqual(
            (
                getPreviousCronRuns({
                    schedule: "0 9 * * *",
                    now,
                    count: 1,
                    timeZone: getLocalTimeZone(),
                }) ?? []
            ).map((run) => run.toISOString()),
        );
    });

    it("reads 09:00 in New York as 13:00 UTC in July and skips the missing 02:00", () => {
        expect(
            (getPreviousCronRuns({
                schedule: "0 9 * * *",
                now: "2026-07-15T14:00:00Z",
                timeZone: "America/New_York",
            }) ?? [])[0]?.toISOString(),
        ).toBe("2026-07-15T13:00:00.000Z");
        expect(
            (getPreviousCronRuns({
                schedule: "0 9 * * *",
                now: "2026-01-15T15:00:00Z",
                timeZone: "America/New_York",
            }) ?? [])[0]?.toISOString(),
        ).toBe("2026-01-15T14:00:00.000Z");
        expect(
            (getPreviousCronRuns({
                schedule: "0 2 * * *",
                now: "2024-03-10T12:00:00Z",
                timeZone: "America/New_York",
            }) ?? [])[0]?.toISOString(),
        ).toBe("2024-03-09T07:00:00.000Z");
    });
});

describe("getPreviousCronRuns system clock, invalid now, and invalid schedule", () => {
    it("starts from the system clock when now is omitted", () => {
        vi.useFakeTimers();
        vi.setSystemTime(new Date("2026-06-15T10:00:00Z"));
        try {
            expect(
                getPreviousCronRuns({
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
            getPreviousCronRuns({
                schedule: "0 9 * * *",
                now: "nope",
                timeZone: "UTC",
            }),
        ).toBeUndefined();
    });

    it("returns undefined when startDate is not a date", () => {
        expect(
            getPreviousCronRuns({
                schedule: "0 9 * * *",
                now: "2026-06-15T10:00:00Z",
                startDate: "nope",
                timeZone: "UTC",
            }),
        ).toBeUndefined();
    });

    it("returns undefined when the schedule text cannot be parsed", () => {
        expect(
            getPreviousCronRuns({
                schedule: "not a cron",
                now: "2026-06-15T10:00:00Z",
                timeZone: "UTC",
            }),
        ).toBeUndefined();
    });
});

describe("getPreviousCronRuns parsed schedule", () => {
    it("accepts a schedule that was already parsed", () => {
        const schedule = parseCronExpression({ expression: "0 9 * * *" });
        expect(
            getPreviousCronRuns({
                schedule: schedule!,
                count: 1,
                now: "2026-06-15T10:00:00Z",
                timeZone: "UTC",
            })?.[0]?.toISOString(),
        ).toBe("2026-06-15T09:00:00.000Z");
    });
});

describe("getPreviousCronRuns with both a day of the month and a weekday", () => {
    it("runs on either the first of the month or a Monday", () => {
        expect(
            getPreviousCronRuns({
                schedule: "0 0 1 * MON",
                now: "2026-11-10T12:00:00Z",
                count: 3,
                timeZone: "UTC",
            })?.map((date) => date.toISOString()),
        ).toEqual([
            "2026-11-09T00:00:00.000Z",
            "2026-11-02T00:00:00.000Z",
            "2026-11-01T00:00:00.000Z",
        ]);
    });
});

describe("getPreviousCronRuns generated backwards", () => {
    it("lists a per-second schedule newest first without scanning the whole day", () => {
        const runs =
            getPreviousCronRuns({
                schedule: "* * * * * *",
                count: 3,
                now: "2026-11-26T10:00:00Z",
                timeZone: "UTC",
            }) ?? [];
        expect(runs.map((run) => run.toISOString())).toEqual([
            "2026-11-26T09:59:59.000Z",
            "2026-11-26T09:59:58.000Z",
            "2026-11-26T09:59:57.000Z",
        ]);
    });

    it("lists a thousand per-second runs across midnight", () => {
        const runs =
            getPreviousCronRuns({
                schedule: "* * * * * *",
                count: 1_000,
                now: "2026-11-26T00:00:10Z",
                timeZone: "UTC",
            }) ?? [];
        expect(runs).toHaveLength(1_000);
        expect(runs[0]?.toISOString()).toBe("2026-11-26T00:00:09.000Z");
        expect(runs[10]?.toISOString()).toBe("2026-11-25T23:59:59.000Z");
        expect(runs[999]?.toISOString()).toBe("2026-11-25T23:43:30.000Z");
    });

    it("looks back and ahead far enough for a leap day across a century year", () => {
        const leapDay = { schedule: "0 0 29 2 *", timeZone: "UTC" };
        const dates = (runs: Date[] | undefined): string[] | undefined =>
            runs?.map((run) => run.toISOString());
        expect(
            dates(
                getPreviousCronRuns({
                    ...leapDay,
                    now: "2104-03-01T00:00:00Z",
                }),
            ),
        ).toEqual(["2104-02-29T00:00:00.000Z"]);
        expect(
            dates(
                getPreviousCronRuns({
                    ...leapDay,
                    now: "2100-12-31T00:00:00Z",
                }),
            ),
        ).toEqual(["2096-02-29T00:00:00.000Z"]);
        expect(
            dates(getNextCronRuns({ ...leapDay, now: "2096-03-01T00:00:00Z" })),
        ).toEqual(["2104-02-29T00:00:00.000Z"]);
        expect(
            dates(getNextCronRuns({ ...leapDay, now: "2026-12-12T00:00:00Z" })),
        ).toEqual(["2028-02-29T00:00:00.000Z"]);
    });

    it("finds a fifth Friday of February 28 years later", () => {
        expect(
            getNextCronRuns({
                schedule: "0 0 * 2 5#5",
                now: "2008-03-01T00:00:00Z",
                timeZone: "UTC",
            })?.map((run) => run.toISOString()),
        ).toEqual(["2036-02-29T00:00:00.000Z"]);
        expect(
            getPreviousCronRuns({
                schedule: "0 0 * 2 5#5",
                now: "2036-03-01T00:00:00Z",
                timeZone: "UTC",
            })?.map((run) => run.toISOString()),
        ).toEqual(["2036-02-29T00:00:00.000Z"]);
    });

    it("rules out a schedule that never matches without walking 400 years", () => {
        for (const schedule of [
            "0 0 30 2 *",
            "0 0 31 4,6,9,11 *",
            "* * 30 2 *",
        ]) {
            expect(
                getNextCronRuns({
                    schedule,
                    now: "2026-12-12T00:00:00Z",
                    timeZone: "America/New_York",
                }),
            ).toEqual([]);
            expect(
                getPreviousCronRuns({
                    schedule,
                    now: "2026-12-12T00:00:00Z",
                    timeZone: "America/New_York",
                }),
            ).toEqual([]);
        }
    }, 30_000);

    it("excludes a run at startDate and stops looking there", () => {
        expect(
            (
                getPreviousCronRuns({
                    schedule: "0 9 * * *",
                    count: 5,
                    now: "2026-11-26T10:00:00Z",
                    startDate: "2026-11-24T09:00:00Z",
                    timeZone: "UTC",
                }) ?? []
            ).map((run) => run.toISOString()),
        ).toEqual(["2026-11-26T09:00:00.000Z", "2026-11-25T09:00:00.000Z"]);
    });

    it("lists the earlier pass of a repeated hour once", () => {
        expect(
            (
                getPreviousCronRuns({
                    schedule: "30 1 * * *",
                    count: 2,
                    now: "2024-11-04T12:00:00Z",
                    timeZone: "America/New_York",
                }) ?? []
            ).map((run) => run.toISOString()),
        ).toEqual(["2024-11-04T06:30:00.000Z", "2024-11-03T05:30:00.000Z"]);
    });

    it("checks options before data and the schedule shape", () => {
        expect(() =>
            getPreviousCronRuns({ schedule: "not a cron", count: 0 }),
        ).toThrow(RangeError);
        expect(() =>
            getPreviousCronRuns({
                schedule: "not a cron",
                timeZone: "Mars/Base",
            }),
        ).toThrow(RangeError);
        expect(() =>
            getPreviousCronRuns({ schedule: 42 as never, timeZone: "UTC" }),
        ).toThrow(
            'getPreviousCronRuns: expected "schedule" to be a cron expression or a parsed schedule, but received 42.',
        );
    });
});

describe("getPreviousCronRuns around a day that a zone skips", () => {
    it("lists each day once when Samoa skips 30 December 2011", () => {
        expect(
            getPreviousCronRuns({
                schedule: "0 15 * * *",
                now: "2012-01-02T00:00:00Z",
                count: 5,
                timeZone: "Pacific/Apia",
            })?.map((run) => run.toISOString()),
        ).toEqual([
            "2012-01-01T01:00:00.000Z",
            "2011-12-31T01:00:00.000Z",
            "2011-12-30T01:00:00.000Z",
            "2011-12-29T01:00:00.000Z",
            "2011-12-28T01:00:00.000Z",
        ]);
    });
});

describe("getPreviousCronRuns in a zone that repeats two hours", () => {
    it("keeps the second repeated hour of the earlier pass", () => {
        // Troll moves from 03:00 back to 01:00 at 01:00 UTC.
        expect(
            getPreviousCronRuns({
                schedule: "30 * * * *",
                now: new Date("2010-10-31T01:00:01Z"),
                count: 3,
                timeZone: "Antarctica/Troll",
            }),
        ).toEqual([
            new Date("2010-10-31T00:30:00Z"),
            new Date("2010-10-30T23:30:00Z"),
            new Date("2010-10-30T22:30:00Z"),
        ]);
    });
});

describe("getPreviousCronRuns at the start of the range of Date", () => {
    it.each(["UTC", "-12:00", "+14:00"])(
        "stops at the first instant in %s",
        (timeZone) => {
            const runs = getPreviousCronRuns({
                schedule: "0 * * * *",
                now: new Date(-8.64e15 + 5 * 3_600_000 + 1),
                count: 9,
                timeZone,
            });

            expect(runs?.map((run) => run.getTime() + 8.64e15)).toEqual(
                [5, 4, 3, 2, 1, 0].map((hour) => hour * 3_600_000),
            );
        },
    );

    it("has no run on a day that the zone skips whole", () => {
        // Samoa went from 29 to 31 December 2011.
        expect(
            getPreviousCronRuns({
                schedule: "0 5 30 12 *",
                now: "2012-06-01T00:00:00Z",
                timeZone: "Pacific/Apia",
            })?.map((run) => run.toISOString()),
        ).toEqual(["2010-12-30T15:00:00.000Z"]);
    });
});
