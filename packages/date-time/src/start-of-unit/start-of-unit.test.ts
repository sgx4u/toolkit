import { describe, expect, it } from "vitest";
import { startOfUnit } from "./start-of-unit.js";

describe("startOfUnit", () => {
    it("matches every example", () => {
        expect(
            startOfUnit({
                date: "2026-11-26T15:45:00Z",
                unit: "day",
                timeZone: "UTC",
            })?.toISOString(),
        ).toBe("2026-11-26T00:00:00.000Z");
        expect(
            startOfUnit({
                date: "2026-11-26T00:00:00Z",
                unit: "decade",
                timeZone: "UTC",
            })?.toISOString(),
        ).toBe("2020-01-01T00:00:00.000Z");
        expect(
            startOfUnit({
                date: "2024-09-08T12:00:00Z",
                unit: "day",
                timeZone: "America/Santiago",
            })?.toISOString(),
        ).toBe("2024-09-08T04:00:00.000Z");
    });

    it("uses weekStartsOn and returns undefined for unusable values", () => {
        expect(
            startOfUnit({
                date: "2026-11-26T15:45:00Z",
                unit: "week",
                timeZone: "UTC",
                weekStartsOn: 1,
            })?.toISOString(),
        ).toBe("2026-11-23T00:00:00.000Z");
        expect(
            startOfUnit({
                date: "2024-02-30",
                unit: "day",
                timeZone: "UTC",
            }),
        ).toBeUndefined();
        expect(
            startOfUnit({
                date: "2026-11-26T15:45:00Z",
                unit: "day",
                timeZone: "Mars/Base",
            }),
        ).toBeUndefined();
    });

    it("does not mutate the input date", () => {
        const date = new Date("2026-11-26T15:45:00Z");
        const time = date.getTime();

        expect(
            startOfUnit({ date, unit: "day", timeZone: "UTC" })?.toISOString(),
        ).toBe("2026-11-26T00:00:00.000Z");
        expect(date.getTime()).toBe(time);
    });

    it("keeps the occurrence of a repeated hour and starts a day at the earlier midnight", () => {
        expect(
            startOfUnit({
                date: "2026-11-01T06:30:00Z",
                unit: "hour",
                timeZone: "America/New_York",
            })?.toISOString(),
        ).toBe("2026-11-01T06:00:00.000Z");
        expect(
            startOfUnit({
                date: "2026-11-01T06:30:00Z",
                unit: "day",
                timeZone: "America/Havana",
            })?.toISOString(),
        ).toBe("2026-11-01T04:00:00.000Z");
    });
});
