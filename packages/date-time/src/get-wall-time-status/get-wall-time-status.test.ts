import { describe, expect, it } from "vitest";
import { getWallTimeStatus } from "./get-wall-time-status.js";

describe("getWallTimeStatus", () => {
    it("finds a skipped, repeated, and ordinary wall time", () => {
        expect(
            getWallTimeStatus({
                parts: { year: 2024, month: 3, day: 10, hour: 2, minute: 30 },
                timeZone: "America/New_York",
            }),
        ).toBe("skipped");
        expect(
            getWallTimeStatus({
                parts: { year: 2024, month: 11, day: 3, hour: 1, minute: 30 },
                timeZone: "America/New_York",
            }),
        ).toBe("repeated");
        expect(
            getWallTimeStatus({
                parts: { year: 2024, month: 6, day: 15, hour: 12 },
                timeZone: "America/New_York",
            }),
        ).toBe("valid");
    });

    it.each([
        { scenario: "February 30", parts: { year: 2026, month: 2, day: 30 } },
        {
            scenario: "February 29 in a non-leap year",
            parts: { year: 2026, month: 2, day: 29 },
        },
        { scenario: "April 31", parts: { year: 2026, month: 4, day: 31 } },
        { scenario: "month 13", parts: { year: 2026, month: 13, day: 1 } },
        {
            scenario: "hour 25",
            parts: { year: 2026, month: 1, day: 1, hour: 25 },
        },
        {
            scenario: "a fractional day",
            parts: { year: 2026, month: 1, day: 1.5 },
        },
    ])("returns undefined for $scenario", ({ parts }) => {
        expect(getWallTimeStatus({ parts, timeZone: "UTC" })).toBeUndefined();
    });

    it("accepts February 29 in a leap year and defaults omitted fields", () => {
        expect(
            getWallTimeStatus({
                parts: { year: 2028, month: 2, day: 29 },
                timeZone: "UTC",
            }),
        ).toBe("valid");
        expect(
            getWallTimeStatus({
                parts: { year: 2026 },
                timeZone: "Asia/Kolkata",
            }),
        ).toBe("valid");
    });

    it("reports a fixed offset as always valid and an unknown zone as undefined", () => {
        expect(
            getWallTimeStatus({
                parts: { year: 2026, month: 3, day: 8, hour: 2, minute: 30 },
                timeZone: "+05:30",
            }),
        ).toBe("valid");
        expect(
            getWallTimeStatus({ parts: { year: 2026 }, timeZone: "Not/AZone" }),
        ).toBeUndefined();
    });

    it("reports the first and last minute of a skipped hour and the edges of a repeated hour", () => {
        const skipped = (hour: number, minute: number) =>
            getWallTimeStatus({
                parts: { year: 2026, month: 3, day: 8, hour, minute },
                timeZone: "America/New_York",
            });
        const repeated = (hour: number, minute: number) =>
            getWallTimeStatus({
                parts: { year: 2026, month: 11, day: 1, hour, minute },
                timeZone: "America/New_York",
            });

        expect(skipped(1, 59)).toBe("valid");
        expect(skipped(2, 0)).toBe("skipped");
        expect(skipped(2, 59)).toBe("skipped");
        expect(skipped(3, 0)).toBe("valid");
        expect(repeated(0, 59)).toBe("valid");
        expect(repeated(1, 0)).toBe("repeated");
        expect(repeated(1, 59)).toBe("repeated");
        expect(repeated(2, 0)).toBe("valid");
    });

    it("returns undefined for a year no instant can represent", () => {
        expect(
            getWallTimeStatus({ parts: { year: 300_000 }, timeZone: "UTC" }),
        ).toBeUndefined();
    });

    it("does not change a frozen arguments object or its parts", () => {
        const parts = Object.freeze({
            year: 2024,
            month: 3,
            day: 10,
            hour: 2,
            minute: 30,
        });
        const input = Object.freeze({
            parts,
            timeZone: "America/New_York",
        });

        expect(getWallTimeStatus(input)).toBe("skipped");
        expect(parts).toEqual({
            year: 2024,
            month: 3,
            day: 10,
            hour: 2,
            minute: 30,
        });
    });
});
