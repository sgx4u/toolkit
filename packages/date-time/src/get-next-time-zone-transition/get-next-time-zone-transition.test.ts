import { describe, expect, it } from "vitest";
import { getNextTimeZoneTransition } from "./get-next-time-zone-transition.js";

describe("getNextTimeZoneTransition", () => {
    it("returns the 2024 New York spring-forward", () => {
        const transition = getNextTimeZoneTransition({
            date: "2024-03-10T00:00:00Z",
            timeZone: "America/New_York",
        });
        expect(transition?.instant.toISOString()).toBe(
            "2024-03-10T07:00:00.000Z",
        );
        expect(transition?.offsetMinutesBefore).toBe(-300);
        expect(transition?.offsetMinutesAfter).toBe(-240);
    });

    it("skips a transition at the exact instant and finds none for a fixed offset", () => {
        expect(
            getNextTimeZoneTransition({
                date: "2024-03-10T07:00:00.000Z",
                timeZone: "America/New_York",
            })?.instant.toISOString(),
        ).toBe("2024-11-03T06:00:00.000Z");
        expect(
            getNextTimeZoneTransition({
                date: "2024-03-10T06:59:59.998Z",
                timeZone: "America/New_York",
            })?.instant.toISOString(),
        ).toBe("2024-03-10T07:00:00.000Z");
        expect(
            getNextTimeZoneTransition({
                date: "2024-03-10T06:59:59.999Z",
                timeZone: "America/New_York",
            })?.instant.toISOString(),
        ).toBe("2024-03-10T07:00:00.000Z");
        expect(
            getNextTimeZoneTransition({
                date: "2026-01-15T00:00:00Z",
                timeZone: "UTC",
            }),
        ).toBeUndefined();
        expect(
            getNextTimeZoneTransition({
                date: "2026-07-15T00:00:00Z",
                timeZone: "+05:30",
            }),
        ).toBeUndefined();
        expect(
            getNextTimeZoneTransition({
                date: "2024-03-10T00:00:00Z",
                timeZone: "UTC",
            }),
        ).toBeUndefined();
        expect(
            getNextTimeZoneTransition({
                date: "2026-06-01T00:00:00Z",
                timeZone: "Asia/Kolkata",
            }),
        ).toBeUndefined();
    });

    it("returns undefined for an unknown zone or a date that is not real", () => {
        expect(
            getNextTimeZoneTransition({
                date: "2026-01-15T00:00:00Z",
                timeZone: "Mars/Base",
            }),
        ).toBeUndefined();
        expect(
            getNextTimeZoneTransition({
                date: "nope",
                timeZone: "America/New_York",
            }),
        ).toBeUndefined();
    });

    it("does not change a frozen arguments object or its Date", () => {
        const date = new Date("2024-03-10T00:00:00.000Z");
        const timeValue = date.getTime();
        const input = Object.freeze({
            date,
            timeZone: "America/New_York",
        });

        const transition = getNextTimeZoneTransition(input);

        expect(date.getTime()).toBe(timeValue);
        expect(transition?.instant).not.toBe(date);
        expect(transition?.instant.toISOString()).toBe(
            "2024-03-10T07:00:00.000Z",
        );
    });

    it("does not search further than two years", () => {
        expect(
            getNextTimeZoneTransition({
                date: "1940-01-01T00:00:00Z",
                timeZone: "Asia/Kolkata",
            })?.instant.toISOString(),
        ).toBe("1941-09-30T18:30:00.000Z");
        expect(
            getNextTimeZoneTransition({
                date: "1939-09-01T00:00:00Z",
                timeZone: "Asia/Kolkata",
            }),
        ).toBeUndefined();
    });
});
