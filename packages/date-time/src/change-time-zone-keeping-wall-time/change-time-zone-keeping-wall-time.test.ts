import { describe, expect, it } from "vitest";
import { changeTimeZoneKeepingWallTime } from "./change-time-zone-keeping-wall-time.js";

describe("changeTimeZoneKeepingWallTime", () => {
    it("keeps the clock reading and moves it into the other zone", () => {
        expect(
            changeTimeZoneKeepingWallTime({
                date: "2026-11-26T03:30:00+05:30",
                fromTimeZone: "Asia/Kolkata",
                toTimeZone: "UTC",
            })?.toISOString(),
        ).toBe("2026-11-26T03:30:00.000Z");
        expect(
            changeTimeZoneKeepingWallTime({
                date: "2026-11-26T09:00:00+05:30",
                fromTimeZone: "Asia/Kolkata",
                toTimeZone: "Europe/London",
            })?.toISOString(),
        ).toBe("2026-11-26T09:00:00.000Z");
    });

    it("reads a date-only string as midnight in the source zone", () => {
        expect(
            changeTimeZoneKeepingWallTime({
                date: "2026-11-26",
                fromTimeZone: "Asia/Kolkata",
                toTimeZone: "UTC",
            })?.toISOString(),
        ).toBe("2026-11-26T00:00:00.000Z");
    });

    it("returns undefined for a date that is not real", () => {
        expect(
            changeTimeZoneKeepingWallTime({
                date: "nope",
                fromTimeZone: "UTC",
                toTimeZone: "Asia/Kolkata",
            }),
        ).toBeUndefined();
        expect(
            changeTimeZoneKeepingWallTime({
                date: new Date(Number.NaN),
                fromTimeZone: "UTC",
                toTimeZone: "Asia/Kolkata",
            }),
        ).toBeUndefined();
    });

    it("returns undefined for a zone the runtime cannot use", () => {
        expect(
            changeTimeZoneKeepingWallTime({
                date: "2026-11-26T03:30:00Z",
                fromTimeZone: "Mars/Base",
                toTimeZone: "UTC",
            }),
        ).toBeUndefined();
        expect(
            changeTimeZoneKeepingWallTime({
                date: "2026-11-26T03:30:00Z",
                fromTimeZone: "UTC",
                toTimeZone: "Mars/Base",
            }),
        ).toBeUndefined();
    });

    it("returns undefined when reject hits a skipped or repeated time", () => {
        expect(
            changeTimeZoneKeepingWallTime({
                date: "2026-03-08T02:30:00Z",
                fromTimeZone: "UTC",
                toTimeZone: "America/New_York",
                disambiguation: "reject",
            }),
        ).toBeUndefined();
        expect(
            changeTimeZoneKeepingWallTime({
                date: "2026-11-01T01:30:00Z",
                fromTimeZone: "UTC",
                toTimeZone: "America/New_York",
                disambiguation: "reject",
            }),
        ).toBeUndefined();
    });

    it("chooses the earlier or later instant at a skipped or repeated time", () => {
        expect(
            changeTimeZoneKeepingWallTime({
                date: "2026-03-08T02:30:00Z",
                fromTimeZone: "UTC",
                toTimeZone: "America/New_York",
                disambiguation: "compatible",
            })?.toISOString(),
        ).toBe("2026-03-08T07:30:00.000Z");
        expect(
            changeTimeZoneKeepingWallTime({
                date: "2026-03-08T02:30:00Z",
                fromTimeZone: "UTC",
                toTimeZone: "America/New_York",
                disambiguation: "earlier",
            })?.toISOString(),
        ).toBe("2026-03-08T06:30:00.000Z");
        expect(
            changeTimeZoneKeepingWallTime({
                date: "2026-03-08T02:30:00Z",
                fromTimeZone: "UTC",
                toTimeZone: "America/New_York",
                disambiguation: "later",
            })?.toISOString(),
        ).toBe("2026-03-08T07:30:00.000Z");
        expect(
            changeTimeZoneKeepingWallTime({
                date: "2026-11-01T01:30:00Z",
                fromTimeZone: "UTC",
                toTimeZone: "America/New_York",
            })?.toISOString(),
        ).toBe("2026-11-01T05:30:00.000Z");
        expect(
            changeTimeZoneKeepingWallTime({
                date: "2026-11-01T01:30:00Z",
                fromTimeZone: "UTC",
                toTimeZone: "America/New_York",
                disambiguation: "later",
            })?.toISOString(),
        ).toBe("2026-11-01T06:30:00.000Z");
    });

    it("does not change a frozen arguments object or its Date", () => {
        const date = new Date("2026-11-26T03:30:00.000Z");
        const timeValue = date.getTime();
        const input = Object.freeze({
            date,
            fromTimeZone: "UTC",
            toTimeZone: "UTC",
        });

        const result = changeTimeZoneKeepingWallTime(input);

        expect(date.getTime()).toBe(timeValue);
        expect(result).not.toBe(date);
        expect(result?.toISOString()).toBe("2026-11-26T03:30:00.000Z");
    });
});
