import { describe, expect, it } from "vitest";
import { formatIsoDate } from "./format-iso-date.js";

describe("formatIsoDate", () => {
    it("formats the zone's calendar date", () => {
        expect(
            formatIsoDate({
                date: "2026-11-25T22:00:00Z",
                timeZone: "Asia/Kolkata",
            }),
        ).toBe("2026-11-26");
        expect(
            formatIsoDate({
                date: "2024-02-29T00:00:00Z",
                timeZone: "UTC",
            }),
        ).toBe("2024-02-29");
        expect(formatIsoDate("2024-02-29T00:00:00Z")).toBe(
            formatIsoDate({
                date: "2024-02-29T00:00:00Z",
                timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
            }),
        );
    });

    it("writes a year outside 0 through 9999 as an expanded year", () => {
        expect(
            formatIsoDate({
                date: new Date(Date.UTC(-5, 0, 1)),
                timeZone: "UTC",
            }),
        ).toBe("-000005-01-01");
        expect(
            formatIsoDate({
                date: new Date(Date.UTC(12345, 0, 1)),
                timeZone: "UTC",
            }),
        ).toBe("+012345-01-01");
    });

    it("returns undefined when the date or zone is not usable", () => {
        expect(
            formatIsoDate({ date: "nope", timeZone: "UTC" }),
        ).toBeUndefined();
        expect(
            formatIsoDate({ date: 0, timeZone: "Mars/Base" }),
        ).toBeUndefined();
        const brokenClockDate = {
            [Symbol.toStringTag]: "Date",
            getTime(): number {
                throw new Error("broken clock");
            },
        };
        expect(
            formatIsoDate({ date: brokenClockDate as never, timeZone: "UTC" }),
        ).toBeUndefined();
    });

    it("does not mutate a frozen arguments object or a Date", () => {
        const date = new Date("2026-11-26T00:00:00Z");
        const time = date.getTime();
        const input = Object.freeze({ date, timeZone: "UTC" });
        expect(formatIsoDate(input)).toBe("2026-11-26");
        expect(date.getTime()).toBe(time);
    });
});
