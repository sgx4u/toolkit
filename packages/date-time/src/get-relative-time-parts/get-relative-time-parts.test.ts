import { describe, expect, it, vi } from "vitest";
import { getRelativeTimeParts } from "../index.js";

const now = "2026-01-01T00:00:00.000Z";

describe("getRelativeTimeParts", () => {
    it("describes three hours in the future", () => {
        expect(
            getRelativeTimeParts({ date: "2026-01-01T03:00:00Z", now }),
        ).toEqual({
            value: 3,
            unit: "hour",
        });
    });

    it("switches unit at 45 seconds and 22 hours and never chooses weeks", () => {
        expect(getRelativeTimeParts({ date: now, now })).toEqual({
            value: 0,
            unit: "second",
        });
        expect(
            getRelativeTimeParts({ date: "2026-01-01T00:00:44.000Z", now }),
        ).toEqual({ value: 44, unit: "second" });
        expect(
            getRelativeTimeParts({ date: "2026-01-01T00:00:45.000Z", now }),
        ).toEqual({ value: 1, unit: "minute" });
        expect(
            getRelativeTimeParts({ date: "2026-01-01T21:59:59.000Z", now }),
        ).toEqual({ value: 22, unit: "hour" });
        expect(
            getRelativeTimeParts({ date: "2026-01-01T22:00:00.000Z", now }),
        ).toEqual({ value: 1, unit: "day" });
        expect(
            getRelativeTimeParts({ date: "2026-01-15T00:00:00.000Z", now }),
        ).toEqual({ value: 14, unit: "day" });
        expect(
            getRelativeTimeParts({ date: "2025-12-31T21:00:00.000Z", now }),
        ).toEqual({ value: -3, unit: "hour" });
        expect(
            getRelativeTimeParts({
                date: "2026-01-15T00:00:00.000Z",
                now,
                unit: "week",
            }),
        ).toEqual({ value: 2, unit: "week" });
    });

    it("rejects an unknown unit or a date that is not real", () => {
        expect(() =>
            getRelativeTimeParts({
                date: "2026-01-01T00:00:00Z",
                now,
                unit: "fortnight" as never,
            }),
        ).toThrow(RangeError);
        expect(() =>
            getRelativeTimeParts({
                date: "2026-01-01T00:00:00Z",
                now,
                unit: "fortnight" as never,
            }),
        ).toThrow('"unit"');
        expect(getRelativeTimeParts({ date: "nope", now })).toBeUndefined();
        expect(
            getRelativeTimeParts({ date: null as never, now }),
        ).toBeUndefined();
        expect(
            getRelativeTimeParts({ date: "2026-01-01T03:00:00Z", now: "nope" }),
        ).toBeUndefined();
    });

    it("defaults the unit to auto", () => {
        const date = "2026-01-01T03:00:00Z";
        expect(getRelativeTimeParts({ date: date, now })).toEqual(
            getRelativeTimeParts({ date: date, now, unit: "auto" }),
        );
    });
});

describe("getRelativeTimeParts system clock", () => {
    it("uses the system clock when now is omitted", () => {
        vi.useFakeTimers();
        vi.setSystemTime(new Date("2026-01-01T00:00:00Z"));
        try {
            expect(
                getRelativeTimeParts({ date: "2026-01-01T03:00:00Z" }),
            ).toEqual({ value: 3, unit: "hour" });
        } finally {
            vi.useRealTimers();
        }
    });
});

describe("getRelativeTimeParts zero", () => {
    it.each([
        { scenario: "a little after now", date: "2026-01-01T00:00:00.200Z" },
        { scenario: "a little before now", date: "2025-12-31T23:59:59.800Z" },
        { scenario: "now", date: now },
    ])("returns a positive zero for $scenario", ({ date }) => {
        const parts = getRelativeTimeParts({ date, now });

        expect(Object.is(parts?.value, 0)).toBe(true);
    });

    it("returns a positive zero for a fixed unit", () => {
        expect(
            Object.is(
                getRelativeTimeParts({
                    date: "2025-12-31T23:59:50Z",
                    now,
                    unit: "minute",
                })?.value,
                0,
            ),
        ).toBe(true);
    });
});
