import { describe, expect, it } from "vitest";
import { isWithinLast } from "./is-within-last.js";

describe("isWithinLast", () => {
    it("matches every example", () => {
        expect(
            isWithinLast({
                date: "2025-12-31T12:00:00Z",
                duration: { days: 1 },
                now: "2026-01-01T00:00:00Z",
                timeZone: "UTC",
            }),
        ).toBe(true);
        expect(
            isWithinLast({
                date: "2026-01-01T00:00:00Z",
                duration: { days: 1 },
                now: "2026-01-01T00:00:00Z",
                timeZone: "UTC",
            }),
        ).toBe(true);
        expect(
            isWithinLast({
                date: "2025-12-30T00:00:00Z",
                duration: { days: 1 },
                now: "2026-01-01T00:00:00Z",
                timeZone: "UTC",
            }),
        ).toBe(false);
    });

    it("uses the current time when now is omitted", () => {
        expect(
            isWithinLast({
                date: new Date(),
                duration: { minutes: 1 },
            }),
        ).toBe(true);
    });

    it("returns false for unusable values and a negative duration", () => {
        expect(
            isWithinLast({
                date: "2024-02-30",
                duration: { days: 1 },
                now: "2026-01-01T00:00:00Z",
                timeZone: "UTC",
            }),
        ).toBe(false);
        expect(
            isWithinLast({
                date: "2025-12-31T12:00:00Z",
                duration: { days: -1 },
                now: "2026-01-01T00:00:00Z",
                timeZone: "UTC",
            }),
        ).toBe(false);
        expect(
            isWithinLast({
                date: "2025-12-31T12:00:00Z",
                duration: { days: 1, hours: -1 },
                now: "2026-01-01T00:00:00Z",
                timeZone: "UTC",
            }),
        ).toBe(false);
        expect(
            isWithinLast({
                date: "2025-12-31T12:00:00Z",
                duration: { days: 1 },
                now: "2026-01-01T00:00:00Z",
                timeZone: "Mars/Base",
            }),
        ).toBe(false);
        expect(
            isWithinLast({
                date: "2025-12-31T12:00:00Z",
                duration: { days: 1 },
                now: "2024-02-30",
                timeZone: "UTC",
            }),
        ).toBe(false);
    });

    it("does not mutate the input date or duration", () => {
        const date = new Date("2025-12-31T12:00:00Z");
        const time = date.getTime();
        const duration = Object.freeze({ days: 1 });

        expect(
            isWithinLast({
                date,
                duration,
                now: "2026-01-01T00:00:00Z",
                timeZone: "UTC",
            }),
        ).toBe(true);
        expect(date.getTime()).toBe(time);
        expect(duration).toEqual({ days: 1 });
    });

    it("includes the far end of a decimal fraction of a second", () => {
        expect(
            isWithinLast({
                date: -1001,
                duration: { seconds: 1.001 },
                now: 0,
            }),
        ).toBe(true);
    });
});

describe("isWithinLast across a clock change", () => {
    it("counts a day of 23 hours in the zone", () => {
        const last = {
            now: "2026-03-08T12:00:00-04:00",
            timeZone: "America/New_York",
            duration: { days: 1 },
        };
        expect(
            isWithinLast({ ...last, date: "2026-03-07T12:00:00-05:00" }),
        ).toBe(true);
        expect(
            isWithinLast({ ...last, date: "2026-03-07T11:59:59-05:00" }),
        ).toBe(false);
    });
});
