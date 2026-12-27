import { describe, expect, it } from "vitest";
import { isToday } from "./is-today.js";

describe("isToday", () => {
    it("matches every example", () => {
        expect(
            isToday({
                date: "2026-11-26T23:00:00Z",
                now: "2026-11-26T01:00:00Z",
                timeZone: "UTC",
            }),
        ).toBe(true);
        expect(
            isToday({
                date: "2026-11-26T12:00:00Z",
                now: "2026-11-26T20:00:00Z",
                timeZone: "UTC",
            }),
        ).toBe(true);
        expect(
            isToday({
                date: "2026-11-26T12:00:00Z",
                now: "2026-11-26T20:00:00Z",
                timeZone: "Asia/Kolkata",
            }),
        ).toBe(false);
    });

    it("accepts the bare form and the current instant", () => {
        expect(isToday(new Date())).toBe(true);
        expect(
            isToday({
                date: "2026-11-26T23:00:00Z",
                now: "2026-11-27T01:00:00Z",
                timeZone: "UTC",
            }),
        ).toBe(false);
    });

    it("returns false for unusable values", () => {
        expect(isToday("2024-02-30")).toBe(false);
        expect(
            isToday({
                date: "2026-11-26T23:00:00Z",
                now: "2024-02-30",
                timeZone: "UTC",
            }),
        ).toBe(false);
        expect(
            isToday({
                date: "2026-11-26T23:00:00Z",
                now: "2026-11-26T01:00:00Z",
                timeZone: "Mars/Base",
            }),
        ).toBe(false);
    });

    it("does not mutate the input date", () => {
        const date = new Date("2026-11-26T23:00:00Z");
        const time = date.getTime();

        expect(
            isToday({
                date,
                now: "2026-11-26T01:00:00Z",
                timeZone: "UTC",
            }),
        ).toBe(true);
        expect(date.getTime()).toBe(time);
    });
});
