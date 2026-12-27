import { describe, expect, it } from "vitest";
import { isTomorrow } from "./is-tomorrow.js";

describe("isTomorrow", () => {
    it("matches every example", () => {
        expect(
            isTomorrow({
                date: "2026-11-27T00:00:00Z",
                now: "2026-11-26T00:00:00Z",
                timeZone: "UTC",
            }),
        ).toBe(true);
        expect(
            isTomorrow({
                date: "2026-11-27T20:00:00Z",
                now: "2026-11-26T20:00:00Z",
                timeZone: "Asia/Kolkata",
            }),
        ).toBe(true);
        expect(
            isTomorrow({
                date: "2026-11-26T20:00:00Z",
                now: "2026-11-26T20:00:00Z",
                timeZone: "Asia/Kolkata",
            }),
        ).toBe(false);
    });

    it("accepts the bare form against the current day", () => {
        expect(isTomorrow(new Date())).toBe(false);
    });

    it("returns false for unusable values", () => {
        expect(isTomorrow("2024-02-30")).toBe(false);
        expect(
            isTomorrow({
                date: "2026-11-27T00:00:00Z",
                now: "not-a-date",
                timeZone: "UTC",
            }),
        ).toBe(false);
        expect(
            isTomorrow({
                date: "2026-11-27T00:00:00Z",
                now: "2026-11-26T00:00:00Z",
                timeZone: "Mars/Base",
            }),
        ).toBe(false);
    });

    it("does not mutate the input date", () => {
        const date = new Date("2026-11-27T00:00:00Z");
        const time = date.getTime();

        expect(
            isTomorrow({
                date,
                now: "2026-11-26T00:00:00Z",
                timeZone: "UTC",
            }),
        ).toBe(true);
        expect(date.getTime()).toBe(time);
    });
});
