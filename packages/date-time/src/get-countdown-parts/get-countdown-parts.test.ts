import { describe, expect, it, vi } from "vitest";
import { getCountdownParts } from "./get-countdown-parts.js";

describe("getCountdownParts", () => {
    it("splits a remaining span from days by default", () => {
        expect(
            getCountdownParts({
                target: "2026-01-02T01:02:03.004Z",
                now: "2026-01-01T00:00:00Z",
            }),
        ).toEqual({
            days: 1,
            hours: 1,
            minutes: 2,
            seconds: 3,
            milliseconds: 4,
            totalMilliseconds: 90_123_004,
            isComplete: false,
        });
        expect(
            getCountdownParts({
                target: "2026-01-01T01:00:00Z",
                now: "2026-01-01T00:00:00Z",
                largestUnit: "hour",
            })?.hours,
        ).toBe(1);
        expect(
            getCountdownParts({
                target: "2026-01-02T00:00:00Z",
                now: "2026-01-01T00:00:00Z",
            })?.days,
        ).toBe(1);
        expect(
            getCountdownParts({
                target: "2026-01-01T00:00:00Z",
                now: "2026-01-01T01:00:00Z",
            })?.isComplete,
        ).toBe(true);
        expect(
            getCountdownParts({
                target: "2026-01-01T00:00:01.500Z",
                now: "2026-01-01T00:00:00Z",
                largestUnit: "second",
            })?.milliseconds,
        ).toBe(500);
        expect(getCountdownParts("2026-01-02T00:00:00Z")?.isComplete).toBe(
            getCountdownParts({ target: "2026-01-02T00:00:00Z" })?.isComplete,
        );
    });

    it("counts from the system clock when now is omitted", () => {
        vi.useFakeTimers();
        vi.setSystemTime(new Date("2026-01-01T00:00:00Z"));
        try {
            expect(
                getCountdownParts({ target: "2026-01-02T00:00:00Z" }),
            ).toMatchObject({ days: 1, totalMilliseconds: 86_400_000 });
        } finally {
            vi.useRealTimers();
        }
    });

    it("reads a date-only target in the zone", () => {
        expect(
            getCountdownParts({
                target: "2026-01-02",
                now: "2026-01-01T00:00:00Z",
                timeZone: "America/New_York",
            }),
        ).toMatchObject({ days: 1, hours: 5, minutes: 0 });
    });

    it("returns undefined for a bad zone or an unusable target", () => {
        expect(
            getCountdownParts({
                target: "nope",
                now: "2026-01-01T00:00:00Z",
            }),
        ).toBeUndefined();
        expect(
            getCountdownParts({ target: new Date(0), timeZone: "Not/AZone" }),
        ).toBeUndefined();
    });

    it("does not mutate a frozen arguments object", () => {
        const input = Object.freeze({
            target: "2026-01-02T00:00:00Z",
            now: "2026-01-01T00:00:00Z",
        });
        expect(getCountdownParts(input)?.days).toBe(1);
    });
});

describe("getCountdownParts after the target", () => {
    it("gives zero for every field", () => {
        expect(
            getCountdownParts({
                target: "2026-01-01T00:00:00Z",
                now: "2026-01-02T00:00:00Z",
            }),
        ).toEqual({
            days: 0,
            hours: 0,
            minutes: 0,
            seconds: 0,
            milliseconds: 0,
            totalMilliseconds: 0,
            isComplete: true,
        });
    });
});
