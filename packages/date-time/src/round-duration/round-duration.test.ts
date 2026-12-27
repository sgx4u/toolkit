import { describe, expect, it } from "vitest";
import { roundDuration } from "./round-duration.js";

describe("roundDuration", () => {
    it("rounds 90 minutes to 2 hours", () => {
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
        expect(
            roundDuration({
                duration: { minutes: 20 },
                smallestUnit: "hour",
                mode: "up",
            }),
        ).toEqual({ hours: 1 });
        expect(
            roundDuration({
                duration: { minutes: -90 },
                smallestUnit: "hour",
            }),
        ).toEqual({ hours: -2 });
    });
});

describe("roundDuration unusable input and unit shapes", () => {
    it("returns undefined when the duration is not usable", () => {
        expect(
            roundDuration({
                duration: { hours: 1, days: -1 },
                smallestUnit: "hour",
            }),
        ).toBeUndefined();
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

    it("returns undefined for a calendar unit without relativeTo", () => {
        expect(
            roundDuration({ duration: { days: 1 }, smallestUnit: "month" }),
        ).toBeUndefined();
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
    it("returns undefined for an unusable time zone without relativeTo", () => {
        expect(
            roundDuration({
                duration: { hours: 1 },
                smallestUnit: "hour",
                timeZone: "Mars/Base",
            }),
        ).toBeUndefined();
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
        "rounds %i hours next to a day that the zone skips whole",
        (hours) => {
            const relativeTo = "2011-12-31T00:00:00+14:00";
            const rounded = roundDuration({
                duration: { hours },
                smallestUnit: "day",
                mode: "down",
                relativeTo,
                timeZone: "Pacific/Apia",
            });

            expect(rounded).toEqual(hours === -6 ? { days: -1 } : { days: -2 });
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
        expect(roundDuration(month)).toBeUndefined();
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

describe("roundDuration collapses into one unit", () => {
    it("returns a single field in the smallest unit", () => {
        expect(
            roundDuration({
                duration: { hours: 1, minutes: 20 },
                smallestUnit: "minute",
            }),
        ).toEqual({ minutes: 80 });
    });

    it("does not change a frozen duration or a Date used as relativeTo", () => {
        const duration = Object.freeze({ minutes: 90 });
        const relativeTo = new Date("2026-01-01T00:00:00Z");
        const time = relativeTo.getTime();

        expect(roundDuration({ duration, smallestUnit: "hour" })).toEqual({
            hours: 2,
        });
        expect(
            roundDuration({
                duration: { days: 1 },
                smallestUnit: "day",
                relativeTo,
                timeZone: "UTC",
            }),
        ).toEqual({ days: 1 });
        expect(duration).toEqual({ minutes: 90 });
        expect(relativeTo.getTime()).toBe(time);
    });

    it("does not round a decimal fraction of a unit to the next unit", () => {
        expect(
            roundDuration({
                duration: { hours: 1.1 },
                smallestUnit: "second",
                mode: "up",
            }),
        ).toEqual({ seconds: 3960 });
        expect(
            roundDuration({
                duration: { seconds: 1.001 },
                smallestUnit: "millisecond",
                mode: "down",
            }),
        ).toEqual({ milliseconds: 1001 });
    });
});
