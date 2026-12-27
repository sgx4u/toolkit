import { describe, expect, it } from "vitest";
import { isValidInterval } from "./is-valid-interval.js";

describe("isValidInterval", () => {
    it("matches the documented examples", () => {
        expect(isValidInterval({ start: new Date(0), end: new Date(1) })).toBe(
            true,
        );
        expect(isValidInterval({ start: new Date(0), end: new Date(0) })).toBe(
            true,
        );
        expect(isValidInterval({ start: new Date(1), end: new Date(0) })).toBe(
            false,
        );
    });

    it("accepts an empty interval, numbers and strings", () => {
        expect(
            isValidInterval({
                start: new Date("2026-11-26T00:00:00.000Z"),
                end: new Date("2026-11-26T00:00:00.000Z"),
            }),
        ).toBe(true);
        expect(isValidInterval({ start: 0, end: 0 })).toBe(true);
        expect(
            isValidInterval({
                start: "2026-01-01T00:00:00Z",
                end: "2026-01-02T00:00:00Z",
            }),
        ).toBe(true);
    });

    it("tests an interval that has a value of its own", () => {
        const booking = {
            start: new Date(0),
            end: new Date(1),
            value: "Booking",
        };

        expect(isValidInterval(booking)).toBe(true);
        expect(isValidInterval({ ...booking, end: new Date(-1) })).toBe(false);
    });

    it("returns false for a value that is not an interval", () => {
        const rejected = [
            null,
            undefined,
            "2026-01-01/2026-01-02",
            {},
            { start: new Date(0) },
            { end: new Date(1) },
            { start: new Date(Number.NaN), end: new Date(1) },
            { start: "nope", end: "2026-01-02T00:00:00Z" },
            [],
        ];
        for (const value of rejected) {
            expect(isValidInterval(value)).toBe(false);
        }
    });

    it("accepts numeric timestamps in either order only when the end is not earlier", () => {
        expect(isValidInterval({ start: 10, end: 20 })).toBe(true);
        expect(isValidInterval({ start: 20, end: 10 })).toBe(false);
    });

    it("orders a date-only side against a date-time in timeZone", () => {
        const interval = { start: "2026-01-02", end: "2026-01-01T18:00:00Z" };

        expect(
            isValidInterval({ value: interval, timeZone: "Asia/Tokyo" }),
        ).toBe(true);
        expect(isValidInterval({ value: interval, timeZone: "UTC" })).toBe(
            false,
        );
        expect(
            isValidInterval({ value: interval, timeZone: "Mars/Base" }),
        ).toBe(false);
    });

    it("does not catch an error thrown by a getter on the caller's object", () => {
        const interval = {
            get start(): Date {
                throw new Error("getter failed");
            },
            end: new Date(1),
        };

        expect(() => isValidInterval(interval)).toThrow("getter failed");
    });

    it("does not mutate frozen inputs", () => {
        const start = new Date(0);
        const end = new Date(1);
        const value = Object.freeze({ start, end });

        expect(isValidInterval(value)).toBe(true);
        expect(start.getTime()).toBe(0);
        expect(end.getTime()).toBe(1);
    });
});
