import { describe, expect, it } from "vitest";
import { addToTimeOfDay } from "../index.js";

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

    it("rejects months and years and returns undefined for bad data", () => {
        expect(() =>
            addToTimeOfDay({
                time: { hour: 1, minute: 0, second: 0, millisecond: 0 },
                duration: { months: 1 },
            }),
        ).toThrow(RangeError);
        expect(() =>
            addToTimeOfDay({
                time: { hour: 1, minute: 0, second: 0, millisecond: 0 },
                duration: { years: 1 },
            }),
        ).toThrow(
            'addToTimeOfDay: expected "duration" to be free of months and years, but received an object.',
        );
        expect(
            addToTimeOfDay({ time: null as never, duration: { hours: 1 } }),
        ).toBeUndefined();
    });
});

describe("addToTimeOfDay invalid duration", () => {
    it("returns undefined when the duration is not usable", () => {
        expect(
            addToTimeOfDay({
                time: { hour: 9, minute: 0, second: 0, millisecond: 0 },
                duration: "nope" as never,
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
