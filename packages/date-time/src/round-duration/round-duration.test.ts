import { describe, expect, it } from "vitest";
import {
    differenceInUnit,
    getIntervalDuration,
    listDatesInInterval,
    roundDuration,
    splitInterval,
} from "../index.js";

describe("duration rounding and interval stepping", () => {
    it("rounds 90 minutes to 2 hours and splits ten milliseconds into three pieces", () => {
        expect(
            roundDuration({
                duration: { minutes: 90 },
                smallestUnit: "hour",
            }),
        ).toEqual({
            hours: 2,
        });
        expect(
            roundDuration({
                duration: { minutes: 20 },
                smallestUnit: "hour",
                mode: "down",
            }),
        ).toEqual({});
        const pieces = splitInterval({
            start: new Date(0),
            end: new Date(10),
            step: { milliseconds: 4 },
        });
        expect(pieces).toEqual([
            { start: new Date(0), end: new Date(4) },
            { start: new Date(4), end: new Date(8) },
            { start: new Date(8), end: new Date(10) },
        ]);
        expect(
            getIntervalDuration({
                interval: { start: new Date(0), end: new Date(90 * 60 * 1000) },
            }),
        ).toEqual({ hours: 1, minutes: 30 });
        expect(
            listDatesInInterval({
                start: new Date("2026-01-01T00:00:00Z"),
                end: new Date("2026-01-03T00:00:00Z"),
                timeZone: "UTC",
            })?.map((date) => date.toISOString()),
        ).toEqual(["2026-01-01T00:00:00.000Z", "2026-01-02T00:00:00.000Z"]);
        expect(() =>
            splitInterval({
                start: new Date(0),
                end: new Date(10),
                step: { milliseconds: 0 },
            }),
        ).toThrow(RangeError);
    });
});

describe("roundDuration unusable input and unit shapes", () => {
    it("returns undefined when the duration is not usable", () => {
        expect(
            roundDuration({ duration: "nope" as never, smallestUnit: "hour" }),
        ).toBeUndefined();
    });

    it("throws a RangeError for an unknown mode", () => {
        expect(() =>
            roundDuration({
                duration: { minutes: 90 },
                smallestUnit: "hour",
                mode: "sideways" as never,
            }),
        ).toThrow(RangeError);
    });

    it("returns undefined when relativeTo is not a date", () => {
        expect(
            roundDuration({
                duration: { days: 1 },
                smallestUnit: "month",
                relativeTo: "nope",
                timeZone: "UTC",
            }),
        ).toBeUndefined();
    });

    it("throws a RangeError for a calendar unit without relativeTo", () => {
        expect(() =>
            roundDuration({ duration: { days: 1 }, smallestUnit: "month" }),
        ).toThrow(RangeError);
    });

    it.each([
        {
            scenario: "weeks",
            duration: { days: 10 },
            smallestUnit: "week" as const,
            expected: { weeks: 1 },
        },
        {
            scenario: "days",
            duration: { hours: 40 },
            smallestUnit: "day" as const,
            expected: { days: 2 },
        },
        {
            scenario: "minutes",
            duration: { seconds: 100 },
            smallestUnit: "minute" as const,
            expected: { minutes: 2 },
        },
    ])("rounds to $scenario", ({ duration, smallestUnit, expected }) => {
        expect(roundDuration({ duration, smallestUnit })).toEqual(expected);
    });

    it("rounds to years and quarters from a start date", () => {
        const relativeTo = "2026-01-01T00:00:00Z";
        expect(
            roundDuration({
                duration: { months: 7 },
                smallestUnit: "year",
                relativeTo,
                timeZone: "UTC",
            }),
        ).toEqual({
            years: 1,
        });
        expect(
            roundDuration({
                duration: { months: 7 },
                smallestUnit: "quarter",
                relativeTo,
                timeZone: "UTC",
            }),
        ).toEqual({
            months: 6,
        });
    });
});

describe("roundDuration relativeTo without a time zone", () => {
    it("measures a calendar unit from the instant in the system zone", () => {
        expect(
            roundDuration({
                duration: { months: 7 },
                smallestUnit: "year",
                relativeTo: "2026-06-15T12:00:00Z",
            }),
        ).toEqual({ years: 1 });
    });
});

describe("roundDuration with relativeTo across a clock change", () => {
    const newYork = { relativeTo: "2026-03-08", timeZone: "America/New_York" };

    it("uses the real length of the day", () => {
        // 2026-03-08 has 23 hours in New York.
        expect(
            roundDuration({
                duration: { hours: 11.6 },
                smallestUnit: "day",
                ...newYork,
            }),
        ).toEqual({ days: 1 });
        expect(
            roundDuration({
                duration: { hours: 23 },
                smallestUnit: "day",
                mode: "down",
                ...newYork,
            }),
        ).toEqual({ days: 1 });
        expect(
            roundDuration({
                duration: { hours: 11 },
                smallestUnit: "day",
                ...newYork,
            }),
        ).toEqual({});
    });

    it("keeps 24 hours as a day when no clock change is near", () => {
        expect(
            roundDuration({
                duration: { hours: 36 },
                smallestUnit: "day",
                relativeTo: "2026-01-10",
                timeZone: "America/New_York",
            }),
        ).toEqual({ days: 2 });
        expect(
            roundDuration({
                duration: { hours: -36 },
                smallestUnit: "day",
                mode: "down",
                relativeTo: "2026-01-10",
                timeZone: "America/New_York",
            }),
        ).toEqual({ days: -1 });
    });
});

describe("roundDuration option checks", () => {
    it("checks timeZone without relativeTo, under its own name", () => {
        expect(() =>
            roundDuration({
                duration: { hours: 1 },
                smallestUnit: "hour",
                timeZone: "Mars/Base",
            }),
        ).toThrow(/^roundDuration: expected "timeZone"/);
    });

    it("rejects a calendar unit without relativeTo before reading the duration", () => {
        expect(() =>
            roundDuration({ duration: null as never, smallestUnit: "month" }),
        ).toThrow(RangeError);
    });
});

describe("roundDuration on the calendar", () => {
    const relativeTo = "2026-01-31T00:00:00Z";

    it.each([
        [{ days: 10 }, "week", "nearest", { weeks: 1 }],
        [{ days: 10 }, "week", "up", { weeks: 2 }],
        [{ days: -10 }, "week", "up", { weeks: -2 }],
        [{ days: -10 }, "week", "down", { weeks: -1 }],
        [{ months: 4 }, "quarter", "nearest", { months: 3 }],
        [{ hours: 2 }, "day", "down", {}],
    ] as const)(
        "rounds %j to a %s, %s",
        (duration, smallestUnit, mode, rounded) => {
            expect(
                roundDuration({
                    duration,
                    smallestUnit,
                    mode,
                    relativeTo,
                    timeZone: "UTC",
                }),
            ).toEqual(rounded);
        },
    );

    it.each([-6, -24, -36])(
        "agrees with differenceInUnit for %i hours next to a day that the zone skips whole",
        (hours) => {
            // Samoa went from 29 to 31 December 2011.
            const relativeTo = "2011-12-31T00:00:00+14:00";
            const days = differenceInUnit({
                earlier: relativeTo,
                later: new Date(Date.parse(relativeTo) + hours * 3_600_000),
                unit: "day",
                timeZone: "Pacific/Apia",
            });

            expect(
                roundDuration({
                    duration: { hours },
                    smallestUnit: "day",
                    mode: "down",
                    relativeTo,
                    timeZone: "Pacific/Apia",
                }),
            ).toEqual({ days });
        },
    );

    it.each([
        { months: 1e9 },
        { days: 1e12 },
        { years: Number.MAX_SAFE_INTEGER },
        { weeks: 1.7e308 },
    ])(
        "returns undefined when %j ends outside the range of Date",
        (duration) => {
            expect(
                roundDuration({
                    duration,
                    smallestUnit: "month",
                    relativeTo,
                    timeZone: "UTC",
                }),
            ).toBeUndefined();
        },
    );

    it("counts months across the whole range of Date", () => {
        expect(
            roundDuration({
                duration: { days: 90_000_000 },
                smallestUnit: "month",
                mode: "down",
                relativeTo: "2000-01-01T00:00:00Z",
                timeZone: "UTC",
            }),
        ).toEqual({ months: 2_956_939 });
    });

    it("measures a calendar duration for a clock unit only with relativeTo", () => {
        const month = {
            duration: { months: 1 },
            smallestUnit: "hour",
        } as const;
        expect(
            roundDuration({ ...month, relativeTo, timeZone: "UTC" }),
        ).toEqual({ hours: 28 * 24 });
        expect(() => roundDuration(month)).toThrow(
            'roundDuration: expected "duration" to be free of months and years',
        );
    });

    it("returns undefined when relativeTo is not usable or the length is too large", () => {
        expect(
            roundDuration({
                duration: { hours: 1 },
                smallestUnit: "hour",
                relativeTo: "nope",
                timeZone: "UTC",
            }),
        ).toBeUndefined();
        expect(
            roundDuration({
                duration: { hours: Number.MAX_VALUE },
                smallestUnit: "hour",
            }),
        ).toBeUndefined();
    });
});
