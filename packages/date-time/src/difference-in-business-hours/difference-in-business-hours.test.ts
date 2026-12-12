import { describe, expect, it } from "vitest";
import { differenceInBusinessHours } from "../index.js";

describe("differenceInBusinessHours", () => {
    it("counts the default 09:00 to 17:00 window and ignores time outside it", () => {
        expect(
            differenceInBusinessHours({
                later: "2026-11-27T10:00:00Z",
                earlier: "2026-11-26T16:00:00Z",
                timeZone: "UTC",
            }),
        ).toBe(2);
        expect(
            differenceInBusinessHours({
                later: "2026-11-26T09:00:00Z",
                earlier: "2026-11-26T08:00:00Z",
                timeZone: "UTC",
            }),
        ).toBe(0);
        expect(
            differenceInBusinessHours({
                later: "2026-11-26T16:00:00Z",
                earlier: "2026-11-27T10:00:00Z",
                timeZone: "UTC",
            }),
        ).toBe(-2);
    });

    it("counts a partial leap-day hour and the hours that cross New Year", () => {
        expect(
            differenceInBusinessHours({
                later: "2024-02-29T10:00:00Z",
                earlier: "2024-02-29T09:30:00Z",
                timeZone: "UTC",
            }),
        ).toBe(0.5);
        expect(
            differenceInBusinessHours({
                later: "2024-02-29T17:00:00Z",
                earlier: "2024-02-29T09:00:00Z",
                timeZone: "UTC",
            }),
        ).toBe(8);
        expect(
            differenceInBusinessHours({
                later: "2025-01-01T10:00:00Z",
                earlier: "2024-12-31T16:00:00Z",
                timeZone: "UTC",
            }),
        ).toBe(2);
    });

    it("counts two elapsed hours when the working window contains the spring-forward gap", () => {
        expect(
            differenceInBusinessHours({
                later: "2024-03-10T09:00:00Z",
                earlier: "2024-03-10T05:00:00Z",
                timeZone: "America/New_York",
                workingDays: [1, 2, 3, 4, 5, 6, 7],
                businessHours: [{ start: "01:00", end: "04:00" }],
            }),
        ).toBe(2);
    });

    it("returns undefined for a bad date and throws when the calendar has no open day", () => {
        expect(
            differenceInBusinessHours({
                later: "nope",
                earlier: "2026-01-01T00:00:00Z",
                timeZone: "UTC",
            }),
        ).toBeUndefined();
        expect(() =>
            differenceInBusinessHours({
                later: "2031-01-01T00:00:00Z",
                earlier: "2020-01-01T00:00:00Z",
                timeZone: "UTC",
                workingDays: [],
            }),
        ).toThrow(RangeError);
    });
});

const lunchBreakHours = [
    { start: "09:00", end: "12:00" },
    { start: "13:00", end: "17:00" },
];

describe("differenceInBusinessHours calendar rules", () => {
    it.each([
        {
            scenario: "from Friday afternoon to Monday morning",
            later: "2026-11-30T10:00:00Z",
            earlier: "2026-11-27T16:00:00Z",
            options: {},
            expected: 2,
        },
        {
            scenario: "with the Friday as a holiday",
            later: "2026-11-30T10:00:00Z",
            earlier: "2026-11-27T16:00:00Z",
            options: { holidays: ["2026-11-27"] },
            expected: 1,
        },
        {
            scenario: "across a lunch break",
            later: "2026-11-26T14:00:00Z",
            earlier: "2026-11-26T10:00:00Z",
            options: { businessHours: lunchBreakHours },
            expected: 3,
        },
        {
            scenario: "for identical instants",
            later: "2026-11-26T12:00:00Z",
            earlier: "2026-11-26T12:00:00Z",
            options: {},
            expected: 0,
        },
        {
            scenario: "from Thursday noon to Monday noon",
            later: "2026-11-30T12:00:00Z",
            earlier: "2026-11-26T12:00:00Z",
            options: {},
            expected: 16,
        },
    ])("counts $scenario", ({ later, earlier, options, expected }) => {
        expect(
            differenceInBusinessHours({
                later,
                earlier,
                timeZone: "UTC",
                ...options,
            }),
        ).toBe(expected);
        expect(
            differenceInBusinessHours({
                later: earlier,
                earlier: later,
                timeZone: "UTC",
                ...options,
            }),
        ).toBe(expected === 0 ? 0 : -expected);
    });
});

describe("differenceInBusinessHours long spans", () => {
    it("counts twenty years of working days without a false limit error", () => {
        // 5217 weekdays from 2026-01-01 up to 2046-01-01, eight hours each.
        expect(
            differenceInBusinessHours({
                later: "2046-01-01T00:00:00Z",
                earlier: "2026-01-01T00:00:00Z",
                timeZone: "UTC",
            }),
        ).toBe(41_736);
    });

    it("throws when the span holds more than 25000 working days", () => {
        expect(() =>
            differenceInBusinessHours({
                later: 8.64e15,
                earlier: -8.64e15,
                timeZone: "America/New_York",
            }),
        ).toThrow(
            "differenceInBusinessHours: expected the move to end within 25000 working days of the start, but it does not.",
        );
    });

    it("counts whole-day business days as twenty-four hours each", () => {
        expect(
            differenceInBusinessHours({
                later: "2026-11-30T06:00:00Z",
                earlier: "2026-11-26T12:00:00Z",
                businessHours: [],
                timeZone: "UTC",
            }),
        ).toBe(42);
    });

    it("does not count the later copy of a repeated hour", () => {
        expect(
            differenceInBusinessHours({
                later: "2024-11-03T06:20:00.000Z",
                earlier: "2024-11-03T06:10:00.000Z",
                businessHours: [{ start: "01:00", end: "01:30" }],
                workingDays: [1, 2, 3, 4, 5, 6, 7],
                timeZone: "America/New_York",
            }),
        ).toBe(0);
    });
});

describe("differenceInBusinessHours with no working weekday", () => {
    it("throws before the dates are read", () => {
        expect(() =>
            differenceInBusinessHours({
                ...{ later: "nope", earlier: "nope" },
                workingDays: [],
            } as never),
        ).toThrow(
            'differenceInBusinessHours: expected "workingDays" to contain a working day, but received none.',
        );
    });
});

describe("differenceInBusinessHours at its limit", () => {
    // 1 January 2000 is a Saturday, so 5000 weeks from it hold 25000
    // working days and both ends are closed days.
    const earlier = new Date(Date.UTC(2000, 0, 1));

    it("measures exactly 25000 working days between two closed days", () => {
        expect(
            differenceInBusinessHours({
                earlier,
                later: new Date(Date.UTC(2000, 0, 1 + 35_000, 12)),
                timeZone: "UTC",
            }),
        ).toBe(200_000);
    }, 30_000);

    it("throws for one working day more", () => {
        expect(() =>
            differenceInBusinessHours({
                earlier,
                later: new Date(Date.UTC(2000, 0, 1 + 35_002, 12)),
                timeZone: "UTC",
            }),
        ).toThrow("within 25000 working days");
    });
});
