import { describe, expect, it } from "vitest";
import { addToTimeOfDay } from "./add-to-time-of-day.js";

const midnight = { hour: 0, minute: 0, second: 0, millisecond: 0 };

describe("addToTimeOfDay", () => {
    it("wraps forward past midnight", () => {
        expect(
            addToTimeOfDay({
                time: { hour: 23, minute: 30, second: 0, millisecond: 0 },
                duration: { hours: 2 },
            }),
        ).toEqual({
            time: { hour: 1, minute: 30, second: 0, millisecond: 0 },
            dayOffset: 1,
        });
    });

    it("lands on midnight and walks backward into the previous day", () => {
        expect(
            addToTimeOfDay({
                time: { hour: 23, minute: 59, second: 59, millisecond: 500 },
                duration: { milliseconds: 500 },
            }),
        ).toEqual({ time: midnight, dayOffset: 1 });
        expect(
            addToTimeOfDay({
                time: { hour: 1, minute: 30, second: 0, millisecond: 0 },
                duration: { hours: -2 },
            }),
        ).toEqual({
            time: { hour: 23, minute: 30, second: 0, millisecond: 0 },
            dayOffset: -1,
        });
        expect(
            addToTimeOfDay({
                time: { hour: 23, minute: 0, second: 0, millisecond: 0 },
                duration: { days: 1, hours: 1 },
            }),
        ).toEqual({ time: midnight, dayOffset: 2 });
    });

    it("returns undefined for months, years, and bad data", () => {
        expect(
            addToTimeOfDay({
                time: { hour: 1, minute: 0, second: 0, millisecond: 0 },
                duration: { months: 1 },
            }),
        ).toBeUndefined();
        expect(
            addToTimeOfDay({
                time: { hour: 1, minute: 0, second: 0, millisecond: 0 },
                duration: { years: 1 },
            }),
        ).toBeUndefined();
        expect(
            addToTimeOfDay({
                time: { hour: 1, minute: 0, second: 0, millisecond: 0 },
                duration: { hours: 1, days: -1 },
            }),
        ).toBeUndefined();
    });
});

describe("addToTimeOfDay fields outside a clock and fractions", () => {
    const noon = { hour: 12, minute: 0, second: 0, millisecond: 0 };

    it("returns undefined for an hour that no clock shows", () => {
        expect(
            addToTimeOfDay({
                time: { ...noon, hour: 99 },
                duration: { hours: 1 },
            }),
        ).toBeUndefined();
    });

    it("rounds to a whole millisecond", () => {
        expect(
            addToTimeOfDay({ time: noon, duration: { milliseconds: 1.6 } }),
        ).toEqual({ time: { ...noon, millisecond: 2 }, dayOffset: 0 });
    });
});

describe("addToTimeOfDay past exact integers", () => {
    it("returns undefined instead of a time that is not on a clock", () => {
        expect(
            addToTimeOfDay({
                time: { hour: 0, minute: 0, second: 0, millisecond: 0 },
                duration: { hours: 1e22 },
            }),
        ).toBeUndefined();
    });

    it("does not change a frozen time or duration", () => {
        const time = Object.freeze({
            hour: 23,
            minute: 30,
            second: 0,
            millisecond: 0,
        });
        const duration = Object.freeze({ hours: 2 });

        expect(addToTimeOfDay({ time, duration })).toEqual({
            time: { hour: 1, minute: 30, second: 0, millisecond: 0 },
            dayOffset: 1,
        });
        expect(time).toEqual({
            hour: 23,
            minute: 30,
            second: 0,
            millisecond: 0,
        });
        expect(duration).toEqual({ hours: 2 });
    });
});
