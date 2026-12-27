import { describe, expect, it } from "vitest";
import { isSameUnit } from "./is-same-unit.js";

describe("isSameUnit", () => {
    it("matches every example", () => {
        expect(
            isSameUnit({
                first: "2024-06-15T23:00:00Z",
                second: "2024-06-16T02:00:00Z",
                unit: "day",
                timeZone: "Asia/Kolkata",
            }),
        ).toBe(true);
        expect(
            isSameUnit({
                first: "2024-06-15T23:00:00Z",
                second: "2024-06-16T02:00:00Z",
                unit: "day",
                timeZone: "UTC",
            }),
        ).toBe(false);
        expect(
            isSameUnit({
                first: "2026-11-23T00:00:00Z",
                second: "2026-11-29T00:00:00Z",
                unit: "week",
                timeZone: "UTC",
            }),
        ).toBe(true);
    });

    it("uses weekStartsOn and treats a daylight-saving day as one day", () => {
        expect(
            isSameUnit({
                first: "2026-11-22T00:00:00Z",
                second: "2026-11-23T00:00:00Z",
                unit: "week",
                timeZone: "UTC",
                weekStartsOn: 7,
            }),
        ).toBe(true);
        expect(
            isSameUnit({
                first: "2024-03-10T06:30:00Z",
                second: "2024-03-10T07:30:00Z",
                unit: "day",
                timeZone: "America/New_York",
            }),
        ).toBe(true);
    });

    it("returns false for unusable values", () => {
        expect(
            isSameUnit({
                first: "2024-02-30",
                second: "2024-06-16T02:00:00Z",
                unit: "day",
                timeZone: "UTC",
            }),
        ).toBe(false);
        expect(
            isSameUnit({
                first: "2024-06-15T23:00:00Z",
                second: "2024-06-16T02:00:00Z",
                unit: "fortnight" as never,
                timeZone: "UTC",
            }),
        ).toBe(false);
        expect(
            isSameUnit({
                first: "2024-06-15T23:00:00Z",
                second: "2024-06-16T02:00:00Z",
                unit: "day",
                timeZone: "Mars/Base",
            }),
        ).toBe(false);
    });

    it("does not mutate the input dates", () => {
        const first = new Date("2024-06-15T23:00:00Z");
        const second = new Date("2024-06-16T02:00:00Z");
        const times = [first.getTime(), second.getTime()];

        expect(
            isSameUnit({
                first,
                second,
                unit: "day",
                timeZone: "Asia/Kolkata",
            }),
        ).toBe(true);
        expect([first.getTime(), second.getTime()]).toEqual(times);
    });
});
