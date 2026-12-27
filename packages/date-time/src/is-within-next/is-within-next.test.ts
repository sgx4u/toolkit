import { describe, expect, it } from "vitest";
import { isWithinNext } from "./is-within-next.js";

describe("isWithinNext", () => {
    it("matches every example", () => {
        expect(
            isWithinNext({
                date: "2026-01-01T12:00:00Z",
                duration: { hours: 24 },
                now: "2026-01-01T00:00:00Z",
                timeZone: "UTC",
            }),
        ).toBe(true);
        expect(
            isWithinNext({
                date: "2026-01-02T00:00:00Z",
                duration: { hours: 24 },
                now: "2026-01-01T00:00:00Z",
                timeZone: "UTC",
            }),
        ).toBe(true);
        expect(
            isWithinNext({
                date: "2026-01-02T00:00:00.001Z",
                duration: { hours: 24 },
                now: "2026-01-01T00:00:00Z",
                timeZone: "UTC",
            }),
        ).toBe(false);
    });

    it("uses the current time when now is omitted", () => {
        expect(
            isWithinNext({
                date: new Date(Date.now() + 1_000),
                duration: { minutes: 1 },
            }),
        ).toBe(true);
    });

    it("returns false for unusable values and a negative duration", () => {
        expect(
            isWithinNext({
                date: "2024-02-30",
                duration: { hours: 24 },
                now: "2026-01-01T00:00:00Z",
                timeZone: "UTC",
            }),
        ).toBe(false);
        expect(
            isWithinNext({
                date: "2026-01-01T12:00:00Z",
                duration: { hours: -24 },
                now: "2026-01-01T00:00:00Z",
                timeZone: "UTC",
            }),
        ).toBe(false);
        expect(
            isWithinNext({
                date: "2026-01-01T12:00:00Z",
                duration: { hours: 24 },
                now: "not-a-date",
                timeZone: "UTC",
            }),
        ).toBe(false);
        expect(
            isWithinNext({
                date: "2026-01-01T12:00:00Z",
                duration: { hours: 24 },
                now: "2026-01-01T00:00:00Z",
                timeZone: "Mars/Base",
            }),
        ).toBe(false);
    });

    it("does not mutate the input date", () => {
        const date = new Date("2026-01-01T12:00:00Z");
        const time = date.getTime();

        expect(
            isWithinNext({
                date,
                duration: { hours: 24 },
                now: "2026-01-01T00:00:00Z",
                timeZone: "UTC",
            }),
        ).toBe(true);
        expect(date.getTime()).toBe(time);
    });

    it("includes the far end of a decimal fraction of a second", () => {
        expect(
            isWithinNext({
                date: 1001,
                duration: { seconds: 1.001 },
                now: 0,
            }),
        ).toBe(true);
    });
});

describe("isWithinNext across a clock change", () => {
    it("counts a day of 23 hours in the zone", () => {
        const next = {
            now: "2026-03-07T12:00:00-05:00",
            timeZone: "America/New_York",
            duration: { days: 1 },
        };
        expect(
            isWithinNext({ ...next, date: "2026-03-08T12:00:00-04:00" }),
        ).toBe(true);
        expect(
            isWithinNext({ ...next, date: "2026-03-08T12:00:01-04:00" }),
        ).toBe(false);
    });
});
