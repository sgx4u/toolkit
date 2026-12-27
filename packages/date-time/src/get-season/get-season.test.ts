import { describe, expect, it } from "vitest";
import { getSeason } from "./get-season.js";

describe("getSeason", () => {
    it("matches every documented example", () => {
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
        expect(
            getSeason({ date: "2026-03-01T00:00:00Z", timeZone: "UTC" }),
        ).toBe("spring");
        expect(
            getSeason({
                date: "2026-03-01T00:00:00Z",
                timeZone: "UTC",
                method: "astronomical",
            }),
        ).toBe("winter");
    });

    it("names meteorological seasons in both hemispheres", () => {
        expect(
            getSeason({ date: "2026-01-15T00:00:00Z", timeZone: "UTC" }),
        ).toBe("winter");
        expect(
            getSeason({ date: "2026-04-15T00:00:00Z", timeZone: "UTC" }),
        ).toBe("spring");
        expect(
            getSeason({ date: "2026-10-15T00:00:00Z", timeZone: "UTC" }),
        ).toBe("autumn");
        expect(
            getSeason({
                date: "2026-01-15T00:00:00Z",
                timeZone: "UTC",
                hemisphere: "southern",
            }),
        ).toBe("summer");
        expect(getSeason("2026-07-01T00:00:00Z")).toBe(
            getSeason({
                date: "2026-07-01T00:00:00Z",
                timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
            }),
        );
    });

    it("uses astronomical boundaries near the equinoxes and solstices", () => {
        expect(
            getSeason({
                date: "2026-03-19T00:00:00Z",
                timeZone: "UTC",
                method: "astronomical",
            }),
        ).toBe("winter");
        expect(
            getSeason({
                date: "2026-03-20T00:00:00Z",
                timeZone: "UTC",
                method: "astronomical",
            }),
        ).toBe("spring");
        expect(
            getSeason({
                date: "2026-06-21T00:00:00Z",
                timeZone: "UTC",
                method: "astronomical",
            }),
        ).toBe("summer");
        expect(
            getSeason({
                date: "2026-09-22T00:00:00Z",
                timeZone: "UTC",
                method: "astronomical",
            }),
        ).toBe("autumn");
        expect(
            getSeason({
                date: "2026-12-21T00:00:00Z",
                timeZone: "UTC",
                method: "astronomical",
            }),
        ).toBe("winter");
        expect(
            getSeason({
                date: "2026-06-21T00:00:00Z",
                timeZone: "UTC",
                method: "astronomical",
                hemisphere: "southern",
            }),
        ).toBe("winter");
        expect(
            getSeason({
                date: "2026-12-21T00:00:00Z",
                timeZone: "UTC",
                method: "astronomical",
                hemisphere: "southern",
            }),
        ).toBe("summer");
        expect(
            getSeason({
                date: "2026-09-22T00:00:00Z",
                timeZone: "UTC",
                method: "astronomical",
                hemisphere: "southern",
            }),
        ).toBe("spring");
    });

    it("returns undefined for an unusable date or zone", () => {
        expect(getSeason({ date: "nope", timeZone: "UTC" })).toBeUndefined();
        expect(
            getSeason({
                date: "2026-06-15T00:00:00Z",
                timeZone: "Mars/Base",
            }),
        ).toBeUndefined();
    });

    it("reads the wall-clock date in the zone", () => {
        expect(
            getSeason({
                date: "2026-03-01T04:30:00Z",
                timeZone: "America/New_York",
            }),
        ).toBe("winter");
        expect(
            getSeason({
                date: "2026-03-01T05:00:00Z",
                timeZone: "America/New_York",
            }),
        ).toBe("spring");
    });

    it("does not mutate a frozen date or arguments object", () => {
        const date = Object.freeze(new Date("2026-07-01T00:00:00Z"));
        const time = date.getTime();
        const input = Object.freeze({ date, timeZone: "UTC" });

        expect(getSeason(input)).toBe("summer");
        expect(date.getTime()).toBe(time);
    });
});
