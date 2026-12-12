import fc from "fast-check";
import { Temporal } from "temporal-polyfill";
import { describe, expect, it } from "vitest";
import { addBusinessDays, addDuration, isBusinessDay } from "../index.js";

describe("business days", () => {
    it("skips the weekend and keeps the time of day", () => {
        expect(
            isBusinessDay({ date: "2026-11-28T00:00:00Z", timeZone: "UTC" }),
        ).toBe(false);
        expect(
            isBusinessDay({ date: "2026-11-27T00:00:00Z", timeZone: "UTC" }),
        ).toBe(true);
        expect(
            addBusinessDays({
                date: "2026-11-27T15:00:00Z",
                amount: 1,
                timeZone: "UTC",
            })?.toISOString(),
        ).toBe("2026-11-30T15:00:00.000Z");
        expect(
            addBusinessDays({
                date: "2026-11-28T15:00:00Z",
                amount: 1,
                timeZone: "UTC",
            })?.toISOString(),
        ).toBe("2026-11-30T15:00:00.000Z");
        expect(
            addBusinessDays({
                date: "2026-11-27T15:00:00Z",
                amount: 0,
                timeZone: "UTC",
            })?.toISOString(),
        ).toBe("2026-11-27T15:00:00.000Z");
        expect(
            isBusinessDay({
                date: "2026-11-26T00:00:00Z",
                timeZone: "UTC",
                holidays: ["2026-11-26"],
            }),
        ).toBe(false);
    });

    it("returns undefined for a bad date or non-integer amount", () => {
        expect(
            addBusinessDays({
                date: "nope",
                amount: 1,
                timeZone: "UTC",
            }),
        ).toBeUndefined();
        expect(
            addBusinessDays({
                date: "2026-11-27T15:00:00Z",
                amount: 1.5,
                timeZone: "UTC",
            }),
        ).toBeUndefined();
    });
});

describe("addBusinessDays backward moves and closed calendars", () => {
    it("moves backward over a weekend", () => {
        expect(
            addBusinessDays({
                date: "2026-11-30T12:00:00Z",
                amount: -1,
                timeZone: "UTC",
            })?.toISOString(),
        ).toBe("2026-11-27T12:00:00.000Z");
    });

    it.each([
        { scenario: "forward", amount: 1 },
        { scenario: "backward", amount: -1 },
    ])("throws when no day is a working day going $scenario", ({ amount }) => {
        expect(() =>
            addBusinessDays({
                date: "2026-11-26T12:00:00Z",
                amount,
                workingDays: [],
                timeZone: "UTC",
            }),
        ).toThrow(RangeError);
    });

    it("throws a TypeError when holidays is not an array", () => {
        expect(() =>
            isBusinessDay({
                date: "2026-11-26T12:00:00Z",
                holidays: "nope" as never,
                timeZone: "UTC",
            }),
        ).toThrow(TypeError);
    });
});

const sparse: unknown[] = [];
sparse[1] = "2026-01-02";

describe("addBusinessDays wall time and long moves", () => {
    it("keeps 02:30 after a day with a clock gap", () => {
        // New York skips 02:00 to 03:00 on Sunday 2026-03-08.
        expect(
            addBusinessDays({
                date: "2026-03-06T02:30:00-05:00",
                amount: 1,
                timeZone: "America/New_York",
            })?.toISOString(),
        ).toBe("2026-03-09T06:30:00.000Z");
        expect(
            addBusinessDays({
                date: "2026-03-06T02:30:00-05:00",
                amount: 6,
                workingDays: [1, 2, 3, 4, 5, 6, 7],
                timeZone: "America/New_York",
            })?.toISOString(),
        ).toBe("2026-03-12T06:30:00.000Z");
    });

    it("moves past a skipped wall time by the length of the gap, as addDuration does", () => {
        // New York skips 02:00 to 03:00 on 8 March 2026.
        const date = "2026-03-07T02:30:00-05:00";
        const timeZone = "America/New_York";
        const moved = addBusinessDays({
            date,
            amount: 1,
            workingDays: [1, 2, 3, 4, 5, 6, 7],
            timeZone,
        });

        expect(moved?.toISOString()).toBe("2026-03-08T07:30:00.000Z");
        expect(moved).toEqual(
            addDuration({ date, duration: { days: 1 }, timeZone }),
        );
    });

    it("counts across more than 3660 closed days in a row", () => {
        const holidays = Array.from({ length: 4000 }, (_, index) => ({
            date: new Date(Date.UTC(2026, 0, 1 + index)),
        }));

        // Holidays cover 2026-01-01 through 2036-12-14, a Sunday.
        expect(
            addBusinessDays({
                date: "2025-12-31T09:00:00Z",
                amount: 1,
                holidays,
                timeZone: "UTC",
            })?.toISOString(),
        ).toBe("2036-12-15T09:00:00.000Z");
    });

    it("answers a huge amount at once", () => {
        // A walk over every step would exceed the test's time limit.
        expect(
            addBusinessDays({
                date: "2026-01-01T00:00:00Z",
                amount: 1e12,
                timeZone: "UTC",
            }),
        ).toBeUndefined();
        expect(
            addBusinessDays({
                date: "2026-01-01T00:00:00Z",
                amount: -1e6,
                timeZone: "UTC",
            })?.toISOString(),
        ).toBe("-001808-12-06T00:00:00.000Z");
    });

    it("throws a package error for junk holidays and a closed week", () => {
        expect(() =>
            addBusinessDays({
                date: "2026-01-01T00:00:00Z",
                amount: 1,
                holidays: [null as never],
                timeZone: "UTC",
            }),
        ).toThrow(
            'addBusinessDays: expected "holidays[0]" to be a date or { date, name? }, but received null.',
        );
        expect(() =>
            addBusinessDays({
                date: "2026-01-01T00:00:00Z",
                amount: 1,
                holidays: sparse as never,
                timeZone: "UTC",
            }),
        ).toThrow(TypeError);
        expect(() =>
            addBusinessDays({
                date: "nope",
                amount: 1,
                workingDays: "nope" as never,
            }),
        ).toThrow(TypeError);
    });
});

describe("addBusinessDays against a day-by-day reference", () => {
    const zones = [
        "UTC",
        "America/New_York",
        "Europe/London",
        "Australia/Lord_Howe",
        "America/Sao_Paulo",
    ];

    function reference({
        start,
        amount,
        weekdays,
        holidays,
        timeZone,
    }: {
        start: Temporal.ZonedDateTime;
        amount: number;
        weekdays: readonly number[];
        holidays: ReadonlySet<string>;
        timeZone: string;
    }): number {
        let day = start.toPlainDate();
        let remaining = Math.abs(amount);
        const step = amount > 0 ? 1 : -1;
        while (remaining > 0) {
            day = day.add({ days: step });
            if (
                weekdays.includes(day.dayOfWeek) &&
                !holidays.has(day.toString())
            ) {
                remaining -= 1;
            }
        }

        // ZonedDateTime.with() would keep the starting offset for a repeated time.
        return day
            .toPlainDateTime(start.toPlainTime())
            .toZonedDateTime(timeZone, { disambiguation: "compatible" })
            .epochMilliseconds;
    }

    it("uses the earlier instant of a repeated wall time, like addDuration", () => {
        // 01:30 happens at 14:30Z and at 15:00Z when Lord Howe falls back.
        const options = {
            date: "2026-04-05T15:00:00Z",
            timeZone: "Australia/Lord_Howe",
        } as const;
        const earlierInstant = new Date("2026-04-04T14:30:00Z");
        expect(
            addBusinessDays({
                ...options,
                amount: -1,
                workingDays: [1, 2, 3, 4, 5, 6, 7],
            }),
        ).toEqual(earlierInstant);
        expect(addDuration({ ...options, duration: { days: -1 } })).toEqual(
            earlierInstant,
        );
    });

    it("matches for random calendars, zones, and amounts", () => {
        fc.assert(
            fc.property(
                fc.constantFrom(...zones),
                fc.integer({ min: 1_700_000_000_000, max: 1_800_000_000_000 }),
                fc
                    .integer({ min: -90, max: 90 })
                    .filter((amount) => amount !== 0),
                fc.subarray([1, 2, 3, 4, 5, 6, 7], { minLength: 1 }),
                fc.array(fc.integer({ min: 0, max: 400 }), { maxLength: 12 }),
                (
                    timeZone,
                    startMilliseconds,
                    amount,
                    weekdays,
                    holidayOffsets,
                ) => {
                    const start =
                        Temporal.Instant.fromEpochMilliseconds(
                            startMilliseconds,
                        ).toZonedDateTimeISO(timeZone);
                    const holidays = new Set(
                        holidayOffsets.map((offset) =>
                            start
                                .toPlainDate()
                                .add({ days: offset - 200 })
                                .toString(),
                        ),
                    );

                    expect(
                        addBusinessDays({
                            date: new Date(startMilliseconds),
                            amount,
                            workingDays: weekdays as never,
                            holidays: [...holidays],
                            timeZone,
                        })?.getTime(),
                    ).toBe(
                        reference({
                            start,
                            amount,
                            weekdays,
                            holidays,
                            timeZone,
                        }),
                    );
                },
            ),
            { seed: 20_261_212, numRuns: 150 },
        );
    });
});

describe("addBusinessDays with no working weekday", () => {
    it("throws before the dates are read", () => {
        expect(() =>
            addBusinessDays({
                ...{ date: "nope", amount: 1 },
                workingDays: [],
            } as never),
        ).toThrow(
            'addBusinessDays: expected "workingDays" to contain a working day, but received none.',
        );
    });
});
