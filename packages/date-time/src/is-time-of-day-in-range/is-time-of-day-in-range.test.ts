import { describe, expect, it } from "vitest";
import {
    compareTimesOfDay,
    getTimeOfDay,
    isTimeOfDayInRange,
} from "../index.js";

const evening = { hour: 23, minute: 0, second: 0, millisecond: 0 };
const morning = { hour: 5, minute: 0, second: 0, millisecond: 0 };
const noon = { hour: 12, minute: 0, second: 0, millisecond: 0 };

describe("times of day", () => {
    it("orders times and treats an overnight range as continuous", () => {
        expect(compareTimesOfDay({ first: morning, second: evening })).toBe(-1);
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
            getTimeOfDay({
                date: "2026-11-25T22:00:00.000Z",
                timeZone: "Asia/Kolkata",
            }),
        ).toEqual({ hour: 3, minute: 30, second: 0, millisecond: 0 });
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
    ])("throws a TypeError for an unreadable $scenario", ({ range }) => {
        expect(() => isTimeOfDayInRange({ time: nineAm, range })).toThrow(
            TypeError,
        );
    });
});

describe("isTimeOfDayInRange values that are not a time of day", () => {
    const noon = { hour: 12, minute: 0, second: 0, millisecond: 0 };
    const range = { start: "22:00", end: "06:00" };

    it.each([null, {}, { ...noon, hour: 99 }])(
        "returns false for the time %o",
        (time) => {
            expect(isTimeOfDayInRange({ time: time as never, range })).toBe(
                false,
            );
        },
    );

    it.each([null, {}, { start: "25:00", end: "06:00" }])(
        "throws a TypeError for the range %o",
        (badRange) => {
            expect(() =>
                isTimeOfDayInRange({ time: noon, range: badRange as never }),
            ).toThrow(TypeError);
        },
    );
});
