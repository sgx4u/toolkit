import { describe, expect, it } from "vitest";
import { MILLISECONDS_PER_DAY } from "../constants/time.constant.js";
import { getTimeZoneTransitions } from "../index.js";

const springDay = {
    start: new Date("2024-03-10T00:00:00.000Z"),
    end: new Date("2024-03-11T00:00:00.000Z"),
};

describe("getTimeZoneTransitions", () => {
    it("returns the 2024 New York spring-forward", () => {
        const transitions = getTimeZoneTransitions({
            interval: springDay,
            timeZone: "America/New_York",
        });
        expect(transitions).toHaveLength(1);
        expect(transitions?.[0]?.instant.toISOString()).toBe(
            "2024-03-10T07:00:00.000Z",
        );
        expect(transitions?.[0]?.offsetMinutesBefore).toBe(-300);
        expect(transitions?.[0]?.offsetMinutesAfter).toBe(-240);
        expect(
            getTimeZoneTransitions({
                interval: {
                    start: new Date("2024-03-10T07:00:00.000Z"),
                    end: new Date("2024-03-11T00:00:00.000Z"),
                },
                timeZone: "America/New_York",
            })?.[0]?.instant.toISOString(),
        ).toBe("2024-03-10T07:00:00.000Z");
    });

    it("excludes a transition at the end and an empty or fixed-offset window", () => {
        expect(
            getTimeZoneTransitions({
                interval: {
                    start: new Date("2024-03-10T00:00:00.000Z"),
                    end: new Date("2024-03-10T07:00:00.000Z"),
                },
                timeZone: "America/New_York",
            }),
        ).toEqual([]);
        expect(
            getTimeZoneTransitions({
                interval: {
                    start: new Date("2024-03-10T07:00:00.000Z"),
                    end: new Date("2024-03-10T07:00:00.000Z"),
                },
                timeZone: "America/New_York",
            }),
        ).toEqual([]);
        expect(
            getTimeZoneTransitions({ interval: springDay, timeZone: "UTC" }),
        ).toEqual([]);
        expect(
            getTimeZoneTransitions({ interval: springDay, timeZone: "+05:30" }),
        ).toEqual([]);
    });

    it("rejects a span longer than 50 years or an unknown zone", () => {
        const start = new Date("2000-01-01T00:00:00.000Z");
        const end = new Date(
            start.getTime() + 50 * 365.25 * MILLISECONDS_PER_DAY + 1,
        );
        expect(() =>
            getTimeZoneTransitions({
                interval: { start, end },
                timeZone: "UTC",
            }),
        ).toThrow(RangeError);
        expect(() =>
            getTimeZoneTransitions({
                interval: { start, end },
                timeZone: "UTC",
            }),
        ).toThrow('"interval"');
        expect(() =>
            getTimeZoneTransitions({
                interval: springDay,
                timeZone: "Mars/Base",
            }),
        ).toThrow('"timeZone"');
    });

    it.each([
        { scenario: "null", interval: null },
        {
            scenario: "an end before the start",
            interval: { start: springDay.end, end: springDay.start },
        },
        {
            scenario: "a bound that is not a date",
            interval: { start: "nope", end: springDay.end },
        },
    ])("returns undefined when the interval is $scenario", ({ interval }) => {
        expect(
            getTimeZoneTransitions({
                interval: interval as never,
                timeZone: "UTC",
            }),
        ).toBeUndefined();
    });

    it("includes a span of exactly 50 years", () => {
        const start = new Date("2000-01-01T00:00:00.000Z");
        const end = new Date(
            start.getTime() + 50 * 365.25 * MILLISECONDS_PER_DAY,
        );
        // `+00:00` skips Intl. A 50-year UTC scan exceeds 5s in parallel CI.
        const transitions = getTimeZoneTransitions({
            interval: { start, end },
            timeZone: "+00:00",
        });
        expect(transitions).toEqual([]);
    });

    it("finds both 2024 New York offset changes", () => {
        const transitions = getTimeZoneTransitions({
            interval: {
                start: new Date("2024-01-01T00:00:00.000Z"),
                end: new Date("2025-01-01T00:00:00.000Z"),
            },
            timeZone: "America/New_York",
        });
        expect(
            transitions?.map((transition) => transition.instant.toISOString()),
        ).toEqual(["2024-03-10T07:00:00.000Z", "2024-11-03T06:00:00.000Z"]);
        expect(transitions?.[1]?.offsetMinutesBefore).toBe(-240);
        expect(transitions?.[1]?.offsetMinutesAfter).toBe(-300);
    });
});
