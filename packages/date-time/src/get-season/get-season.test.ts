import { describe, expect, it } from "vitest";
import {
    addDurations,
    formatUtcOffset,
    getSeason,
    listTimeZones,
    negateDuration,
    parseUtcOffset,
} from "../index.js";

describe("seasons, offsets, and duration sums", () => {
    it("names meteorological seasons and formats offsets", () => {
        expect(
            getSeason({ date: "2026-07-01T00:00:00Z", timeZone: "UTC" }),
        ).toBe("summer");
        expect(
            getSeason({
                date: "2026-07-01T00:00:00Z",
                timeZone: "UTC",
                hemisphere: "southern",
            }),
        ).toBe("winter");
        expect(formatUtcOffset({ offsetMinutes: 330 })).toBe("+05:30");
        expect(formatUtcOffset({ offsetMinutes: 330, style: "basic" })).toBe(
            "+0530",
        );
        expect(formatUtcOffset({ offsetMinutes: 0, useZForZero: true })).toBe(
            "Z",
        );
        expect(parseUtcOffset("+05:30")).toBe(330);
        expect(parseUtcOffset("Z")).toBe(0);
        expect(listTimeZones().includes("Africa/Abidjan")).toBe(true);
        expect(negateDuration({ hours: 2 })).toEqual({ hours: -2 });
        expect(
            addDurations({ first: { hours: 1 }, second: { minutes: 30 } }),
        ).toEqual({
            hours: 1,
            minutes: 30,
        });
        expect(
            addDurations({ first: { hours: 1 }, second: { days: -1 } }),
        ).toBeUndefined();
    });
});

describe("getSeason invalid method and date", () => {
    it("throws a RangeError for an unknown method", () => {
        expect(() =>
            getSeason({
                date: "2026-06-15T00:00:00Z",
                method: "solar" as never,
                timeZone: "UTC",
            }),
        ).toThrow(RangeError);
    });

    it("returns undefined when the date is not usable", () => {
        expect(getSeason({ date: "nope", timeZone: "UTC" })).toBeUndefined();
    });
});
