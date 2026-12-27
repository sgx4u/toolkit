import { describe, expect, it, vi } from "vitest";
import { getRelativeTimeParts } from "./get-relative-time-parts.js";

const now = "2026-01-01T00:00:00.000Z";

describe("getRelativeTimeParts", () => {
    it("describes three hours in the future and the past", () => {
        expect(
            getRelativeTimeParts({ date: "2026-01-01T03:00:00Z", now }),
        ).toEqual({ value: 3, unit: "hour" });
        expect(
            getRelativeTimeParts({
                date: "2026-01-01T00:00:00Z",
                now: "2026-01-01T03:00:00Z",
            }),
        ).toEqual({ value: -3, unit: "hour" });
        expect(
            getRelativeTimeParts({
                date: "2026-01-08T00:00:00Z",
                now: "2026-01-01T00:00:00Z",
                unit: "week",
            }),
        ).toEqual({ value: 1, unit: "week" });
        expect(getRelativeTimeParts("2026-01-01T03:00:00Z")).toEqual(
            getRelativeTimeParts({ date: "2026-01-01T03:00:00Z" }),
        );
    });

    it("switches unit at 45 seconds and never chooses weeks automatically", () => {
        expect(
            getRelativeTimeParts({ date: "2026-01-01T00:00:45.000Z", now }),
        ).toEqual({ value: 1, unit: "minute" });
        expect(
            getRelativeTimeParts({ date: "2026-01-15T00:00:00.000Z", now }),
        ).toEqual({ value: 14, unit: "day" });
    });

    it("returns a positive zero", () => {
        expect(
            Object.is(getRelativeTimeParts({ date: now, now })?.value, 0),
        ).toBe(true);
    });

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

    it("returns undefined for an unusable date or zone", () => {
        expect(getRelativeTimeParts({ date: "nope", now })).toBeUndefined();
        expect(
            getRelativeTimeParts({ date: now, now: "nope" }),
        ).toBeUndefined();
        expect(
            getRelativeTimeParts({
                date: now,
                now,
                timeZone: "Not/AZone",
            }),
        ).toBeUndefined();
    });

    it("does not mutate a frozen arguments object", () => {
        const input = Object.freeze({
            date: "2026-01-01T03:00:00Z",
            now,
        });
        expect(getRelativeTimeParts(input)).toEqual({
            value: 3,
            unit: "hour",
        });
    });
});
