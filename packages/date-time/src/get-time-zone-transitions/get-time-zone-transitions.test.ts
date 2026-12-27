import { describe, expect, it } from "vitest";
import { MILLISECONDS_PER_DAY } from "../constants/time.constant.js";
import { getTimeZoneTransitions } from "./get-time-zone-transitions.js";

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

    it("returns undefined for a span longer than 50 years or an unknown zone", () => {
        const start = new Date("2000-01-01T00:00:00.000Z");
        const end = new Date(
            start.getTime() + 50 * 365.25 * MILLISECONDS_PER_DAY + 1,
        );
        expect(
            getTimeZoneTransitions({
                interval: { start, end },
                timeZone: "+00:00",
            }),
        ).toBeUndefined();
        expect(
            getTimeZoneTransitions({
                interval: springDay,
                timeZone: "Mars/Base",
            }),
        ).toBeUndefined();
    });

    it.each([
        {
            scenario: "an end before the start",
            interval: { start: springDay.end, end: springDay.start },
        },
        {
            scenario: "a bound that is not a date",
            interval: { start: new Date(Number.NaN), end: springDay.end },
        },
    ])("returns undefined when the interval is $scenario", ({ interval }) => {
        expect(
            getTimeZoneTransitions({
                interval,
                timeZone: "UTC",
            }),
        ).toBeUndefined();
    });

    it("includes a span of exactly 50 years", () => {
        const start = new Date("2000-01-01T00:00:00.000Z");
        const end = new Date(
            start.getTime() + 50 * 365.25 * MILLISECONDS_PER_DAY,
        );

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
        expect(
            getTimeZoneTransitions({
                interval: {
                    start: new Date("2024-01-01T00:00:00.000Z"),
                    end: new Date("2025-01-01T00:00:00.000Z"),
                },
                timeZone: "UTC",
            }),
        ).toHaveLength(0);
    });

    it("does not change a frozen interval or its dates", () => {
        const start = new Date("2024-03-10T00:00:00.000Z");
        const end = new Date("2024-03-11T00:00:00.000Z");
        const startTime = start.getTime();
        const endTime = end.getTime();
        const interval = Object.freeze({ start, end });
        const input = Object.freeze({
            interval,
            timeZone: "America/New_York",
        });

        const transitions = getTimeZoneTransitions(input);

        expect(start.getTime()).toBe(startTime);
        expect(end.getTime()).toBe(endTime);
        expect(transitions?.[0]?.instant).not.toBe(start);
        expect(transitions?.[0]?.instant).not.toBe(end);
    });

    it("finds two changes seven days apart, the closest any zone had", () => {
        const transitions = getTimeZoneTransitions({
            interval: {
                start: new Date("2000-09-01T00:00:00Z"),
                end: new Date("2000-11-01T00:00:00Z"),
            },
            timeZone: "America/Noronha",
        });
        expect(
            transitions?.map(({ instant }) => instant.toISOString()),
        ).toEqual(["2000-10-08T02:00:00.000Z", "2000-10-15T01:00:00.000Z"]);
    });

    it("reads a date-only string as midnight in the time zone", () => {
        expect(
            getTimeZoneTransitions({
                interval: { start: "2024-03-10", end: "2024-03-11" },
                timeZone: "America/New_York",
            })?.map(({ instant }) => instant.toISOString()),
        ).toEqual(["2024-03-10T07:00:00.000Z"]);
    });
});
