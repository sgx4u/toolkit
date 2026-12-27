import { describe, expect, it } from "vitest";
import { isTimeOfDayInRange } from "./is-time-of-day-in-range.js";

const evening = { hour: 23, minute: 0, second: 0, millisecond: 0 };
const morning = { hour: 5, minute: 0, second: 0, millisecond: 0 };
const noon = { hour: 12, minute: 0, second: 0, millisecond: 0 };

describe("isTimeOfDayInRange", () => {
    it("treats an overnight range as continuous", () => {
        expect(
            isTimeOfDayInRange({
                time: evening,
                range: { start: "22:00", end: "06:00" },
            }),
        ).toBe(true);
        expect(
            isTimeOfDayInRange({
                time: morning,
                range: { start: "22:00", end: "06:00" },
            }),
        ).toBe(true);
        expect(
            isTimeOfDayInRange({
                time: noon,
                range: { start: "22:00", end: "06:00" },
            }),
        ).toBe(false);
        expect(
            isTimeOfDayInRange({
                time: { hour: 6, minute: 0, second: 0, millisecond: 0 },
                range: { start: "22:00", end: "06:00" },
            }),
        ).toBe(false);
        expect(
            isTimeOfDayInRange({
                time: { hour: 6, minute: 0, second: 0, millisecond: 0 },
                range: { start: "22:00", end: "06:00" },
                includeEnd: true,
            }),
        ).toBe(true);
    });
});

describe("isTimeOfDayInRange inclusive end and unreadable bounds", () => {
    const nineAm = { hour: 9, minute: 0, second: 0, millisecond: 0 };

    it("includes the end time only when includeEnd is true", () => {
        const range = { start: "08:00", end: "09:00" };
        expect(isTimeOfDayInRange({ time: nineAm, range })).toBe(false);
        expect(
            isTimeOfDayInRange({ time: nineAm, range, includeEnd: true }),
        ).toBe(true);
    });

    it.each([
        { scenario: "start", range: { start: "nope", end: "09:00" } },
        { scenario: "end", range: { start: "08:00", end: "nope" } },
    ])("returns false for an unreadable $scenario", ({ range }) => {
        expect(isTimeOfDayInRange({ time: nineAm, range })).toBe(false);
    });
});

describe("isTimeOfDayInRange values that are not a time of day", () => {
    const range = { start: "22:00", end: "06:00" };

    it.each([{ ...noon, hour: 99 }])(
        "returns false for the time %o",
        (time) => {
            expect(isTimeOfDayInRange({ time, range })).toBe(false);
        },
    );

    it.each([{ start: "25:00", end: "06:00" }])(
        "returns false for the range %o",
        (badRange) => {
            expect(isTimeOfDayInRange({ time: noon, range: badRange })).toBe(
                false,
            );
        },
    );
});

describe("isTimeOfDayInRange boolean options", () => {
    it("accepts bounds as time-of-day objects and does not change frozen inputs", () => {
        const time = Object.freeze({ ...evening });
        const range = Object.freeze({
            start: Object.freeze({
                hour: 22,
                minute: 0,
                second: 0,
                millisecond: 0,
            }),
            end: Object.freeze({
                hour: 6,
                minute: 0,
                second: 0,
                millisecond: 0,
            }),
        });

        expect(isTimeOfDayInRange({ time, range })).toBe(true);
        expect(time).toEqual(evening);
        expect(range.start).toEqual({
            hour: 22,
            minute: 0,
            second: 0,
            millisecond: 0,
        });
    });
});
