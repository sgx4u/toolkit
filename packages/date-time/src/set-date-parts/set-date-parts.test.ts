import { describe, expect, it } from "vitest";
import { setDateParts } from "./set-date-parts.js";

describe("setDateParts", () => {
    it("matches every example", () => {
        expect(
            setDateParts({
                date: "2026-01-15T00:00:00Z",
                parts: { day: 31 },
                timeZone: "UTC",
            })?.toISOString(),
        ).toBe("2026-01-31T00:00:00.000Z");
        expect(
            setDateParts({
                date: "2026-01-31T00:00:00Z",
                parts: { month: 2 },
                timeZone: "UTC",
            })?.toISOString(),
        ).toBe("2026-02-28T00:00:00.000Z");
        expect(
            setDateParts({
                date: "2024-03-10T06:30:00Z",
                parts: { hour: 2, minute: 30 },
                timeZone: "America/New_York",
            })?.toISOString(),
        ).toBe("2024-03-10T07:30:00.000Z");
    });

    it("rejects a missing day and selects the later overlap", () => {
        expect(
            setDateParts({
                date: "2026-01-31T00:00:00Z",
                parts: { month: 2 },
                timeZone: "UTC",
                overflow: "reject",
            }),
        ).toBeUndefined();
        expect(
            setDateParts({
                date: "2024-11-03T05:30:00Z",
                parts: { hour: 1, minute: 30 },
                timeZone: "America/New_York",
                disambiguation: "later",
            })?.toISOString(),
        ).toBe("2024-11-03T06:30:00.000Z");
    });

    it("returns undefined for unusable values", () => {
        expect(
            setDateParts({
                date: "2026-01-15T00:00:00Z",
                parts: { month: 13 },
                timeZone: "UTC",
            }),
        ).toBeUndefined();
        expect(
            setDateParts({
                date: "2024-02-30",
                parts: { day: 1 },
                timeZone: "UTC",
            }),
        ).toBeUndefined();
        expect(
            setDateParts({
                date: "2026-01-15T00:00:00Z",
                parts: { day: 1 },
                timeZone: "Mars/Base",
            }),
        ).toBeUndefined();
        expect(
            setDateParts({
                date: "2024-03-10T06:30:00Z",
                parts: { hour: 2, minute: 30 },
                timeZone: "America/New_York",
                disambiguation: "reject",
            }),
        ).toBeUndefined();
    });

    it("does not mutate the input date or parts", () => {
        const date = new Date("2026-01-15T00:00:00Z");
        const time = date.getTime();
        const parts = Object.freeze({ day: 31 });

        expect(
            setDateParts({ date, parts, timeZone: "UTC" })?.toISOString(),
        ).toBe("2026-01-31T00:00:00.000Z");
        expect(date.getTime()).toBe(time);
        expect(parts).toEqual({ day: 31 });
    });
});
