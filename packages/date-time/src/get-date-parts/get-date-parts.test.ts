import { describe, expect, it } from "vitest";
import { getDateParts } from "./get-date-parts.js";

describe("getDateParts", () => {
    it("matches every example", () => {
        expect(
            getDateParts({
                date: "2024-06-15T16:00:00.000Z",
                timeZone: "America/New_York",
            })?.hour,
        ).toBe(12);
        expect(
            getDateParts({
                date: "2024-06-15T16:00:00.000Z",
                timeZone: "Asia/Kolkata",
            })?.minute,
        ).toBe(30);
        expect(
            getDateParts({ date: "2024-06-15", timeZone: "UTC" })?.hour,
        ).toBe(0);
        expect(
            getDateParts({
                date: "2024-06-15T16:00:00.000Z",
                timeZone: "Asia/Kolkata",
            })?.offsetMinutes,
        ).toBe(330);
    });

    it("reads ISO weekday and accepts the bare form", () => {
        const parts = getDateParts({
            date: "2024-06-15T16:00:00.000Z",
            timeZone: "UTC",
        });
        expect(parts?.weekday).toBe(6);
        expect(parts?.year).toBe(2024);
        expect(getDateParts("2024-06-15T16:00:00.000Z")?.year).toBe(2024);
    });

    it("returns undefined for an unusable date or zone", () => {
        expect(getDateParts("2024-02-30")).toBeUndefined();
        expect(
            getDateParts({
                date: "2024-06-15T16:00:00.000Z",
                timeZone: "Mars/Base",
            }),
        ).toBeUndefined();
    });

    it("does not mutate the input date", () => {
        const date = new Date("2024-06-15T16:00:00.000Z");
        const time = date.getTime();

        expect(getDateParts({ date, timeZone: "UTC" })?.hour).toBe(16);
        expect(date.getTime()).toBe(time);
    });
});
