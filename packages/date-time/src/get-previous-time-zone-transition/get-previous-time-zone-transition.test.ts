import { describe, expect, it } from "vitest";
import { getPreviousTimeZoneTransition } from "./get-previous-time-zone-transition.js";

describe("getPreviousTimeZoneTransition", () => {
    it("returns the 2024 New York spring-forward", () => {
        const transition = getPreviousTimeZoneTransition({
            date: "2024-03-11T00:00:00Z",
            timeZone: "America/New_York",
        });
        expect(transition?.instant.toISOString()).toBe(
            "2024-03-10T07:00:00.000Z",
        );
        expect(transition?.offsetMinutesBefore).toBe(-300);
        expect(transition?.offsetMinutesAfter).toBe(-240);
        expect(
            getPreviousTimeZoneTransition({
                date: "2024-11-04T00:00:00Z",
                timeZone: "America/New_York",
            })?.instant.toISOString(),
        ).toBe("2024-11-03T06:00:00.000Z");
    });

    it("skips a transition at the exact instant and finds none for a fixed offset", () => {
        expect(
            getPreviousTimeZoneTransition({
                date: "2024-03-10T07:00:00.000Z",
                timeZone: "America/New_York",
            })?.instant.toISOString(),
        ).toBe("2023-11-05T06:00:00.000Z");
        expect(
            getPreviousTimeZoneTransition({
                date: "2024-03-10T07:00:00.001Z",
                timeZone: "America/New_York",
            })?.instant.toISOString(),
        ).toBe("2024-03-10T07:00:00.000Z");
        expect(
            getPreviousTimeZoneTransition({
                date: "2026-01-15T00:00:00Z",
                timeZone: "UTC",
            }),
        ).toBeUndefined();
        expect(
            getPreviousTimeZoneTransition({
                date: "2026-07-15T00:00:00Z",
                timeZone: "+05:30",
            }),
        ).toBeUndefined();
        expect(
            getPreviousTimeZoneTransition({
                date: "2024-06-01T00:00:00Z",
                timeZone: "+05:30",
            }),
        ).toBeUndefined();
    });

    it("returns undefined for an unknown zone or a date that is not real", () => {
        expect(
            getPreviousTimeZoneTransition({
                date: "2026-01-15T00:00:00Z",
                timeZone: "Mars/Base",
            }),
        ).toBeUndefined();
        expect(
            getPreviousTimeZoneTransition({
                date: "nope",
                timeZone: "America/New_York",
            }),
        ).toBeUndefined();
    });

    it("does not change a frozen arguments object or its Date", () => {
        const date = new Date("2024-03-11T00:00:00.000Z");
        const timeValue = date.getTime();
        const input = Object.freeze({
            date,
            timeZone: "America/New_York",
        });

        const transition = getPreviousTimeZoneTransition(input);

        expect(date.getTime()).toBe(timeValue);
        expect(transition?.instant).not.toBe(date);
        expect(transition?.instant.toISOString()).toBe(
            "2024-03-10T07:00:00.000Z",
        );
    });

    it("does not search further than two years", () => {
        expect(
            getPreviousTimeZoneTransition({
                date: "1947-10-01T00:00:00Z",
                timeZone: "Asia/Kolkata",
            })?.instant.toISOString(),
        ).toBe("1945-10-14T17:30:00.000Z");
        expect(
            getPreviousTimeZoneTransition({
                date: "1947-11-01T00:00:00Z",
                timeZone: "Asia/Kolkata",
            }),
        ).toBeUndefined();
    });
});
