import { describe, expect, it } from "vitest";
import { isYesterday } from "./is-yesterday.js";

describe("isYesterday", () => {
    it("matches every example", () => {
        expect(
            isYesterday({
                date: "2026-11-25T00:00:00Z",
                now: "2026-11-26T00:00:00Z",
                timeZone: "UTC",
            }),
        ).toBe(true);
        expect(
            isYesterday({
                date: "2026-11-26T12:00:00Z",
                now: "2026-11-26T20:00:00Z",
                timeZone: "Asia/Kolkata",
            }),
        ).toBe(true);
        expect(
            isYesterday({
                date: "2026-11-26T20:00:00Z",
                now: "2026-11-26T20:00:00Z",
                timeZone: "UTC",
            }),
        ).toBe(false);
    });

    it("accepts the bare form against the current day", () => {
        expect(isYesterday(new Date())).toBe(false);
    });

    it("returns false for unusable values", () => {
        expect(isYesterday("2024-02-30")).toBe(false);
        expect(
            isYesterday({
                date: "2026-11-25T00:00:00Z",
                now: "not-a-date",
                timeZone: "UTC",
            }),
        ).toBe(false);
        expect(
            isYesterday({
                date: "2026-11-25T00:00:00Z",
                now: "2026-11-26T00:00:00Z",
                timeZone: "Mars/Base",
            }),
        ).toBe(false);
    });

    it("does not mutate the input date", () => {
        const date = new Date("2026-11-25T00:00:00Z");
        const time = date.getTime();

        expect(
            isYesterday({
                date,
                now: "2026-11-26T00:00:00Z",
                timeZone: "UTC",
            }),
        ).toBe(true);
        expect(date.getTime()).toBe(time);
    });
});
