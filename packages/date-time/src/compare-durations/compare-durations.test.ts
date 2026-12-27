import { describe, expect, it } from "vitest";
import { compareDurations } from "./compare-durations.js";

describe("compareDurations", () => {
    it("orders clock durations without a reference date", () => {
        expect(
            compareDurations({ first: { hours: 2 }, second: { minutes: 90 } }),
        ).toBe(1);
        expect(
            compareDurations({ first: { minutes: 90 }, second: { hours: 2 } }),
        ).toBe(-1);
        expect(
            compareDurations({
                first: { hours: 1, minutes: 30 },
                second: { minutes: 90 },
            }),
        ).toBe(0);
    });

    it("measures a leap-year month and a 366-day year from a reference date", () => {
        expect(
            compareDurations({
                first: { months: 1 },
                second: { days: 29 },
                relativeTo: "2024-01-31T00:00:00Z",
                timeZone: "UTC",
            }),
        ).toBe(0);
        expect(
            compareDurations({
                first: { months: 1 },
                second: { days: 28 },
                relativeTo: "2023-01-31T00:00:00Z",
                timeZone: "UTC",
            }),
        ).toBe(0);
        expect(
            compareDurations({
                first: { years: 1 },
                second: { days: 366 },
                relativeTo: "2024-01-01T00:00:00Z",
                timeZone: "UTC",
            }),
        ).toBe(0);
        expect(
            compareDurations({
                first: { years: 1 },
                second: { days: 365 },
                relativeTo: "2024-01-01T00:00:00Z",
                timeZone: "UTC",
            }),
        ).toBe(1);
    });

    it("treats one calendar day as shorter than 24 hours across the spring-forward gap", () => {
        expect(
            compareDurations({
                first: { days: 1 },
                second: { hours: 24 },
                relativeTo: "2024-03-10T06:00:00Z",
                timeZone: "America/New_York",
            }),
        ).toBe(-1);
    });

    it("returns undefined when months have no relativeTo, or a duration mixes signs", () => {
        expect(
            compareDurations({
                first: { months: 1 },
                second: { days: 30 },
            }),
        ).toBeUndefined();
        expect(
            compareDurations({
                first: { days: 30 },
                second: { months: 1 },
            }),
        ).toBeUndefined();
        expect(
            compareDurations({
                first: { hours: 1, days: -1 },
                second: { hours: 1 },
            }),
        ).toBeUndefined();
    });

    it("returns undefined for an invalid duration or relativeTo", () => {
        expect(
            compareDurations({
                first: { hours: 1, extra: 1 } as never,
                second: { hours: 1 },
            }),
        ).toBeUndefined();
        expect(
            compareDurations({
                first: { months: 1 },
                second: { days: 30 },
                relativeTo: "nope",
                timeZone: "UTC",
            }),
        ).toBeUndefined();
    });

    it("returns undefined when a length is too large", () => {
        expect(
            compareDurations({
                first: { years: Number.MAX_VALUE },
                second: { hours: 1 },
                relativeTo: "2026-01-01",
                timeZone: "UTC",
            }),
        ).toBeUndefined();
    });

    it("returns undefined for an unusable time zone even without relativeTo", () => {
        expect(
            compareDurations({
                first: { days: 1 },
                second: { days: 1 },
                timeZone: "Nope/Zone",
            }),
        ).toBeUndefined();
    });

    it("does not change frozen durations or a Date used as relativeTo", () => {
        const first = Object.freeze({ hours: 2 });
        const second = Object.freeze({ minutes: 90 });
        const relativeTo = new Date("2026-01-01T00:00:00Z");
        const time = relativeTo.getTime();
        const input = Object.freeze({ first, second, relativeTo });

        expect(compareDurations(input)).toBe(1);
        expect(relativeTo.getTime()).toBe(time);
        expect(first).toEqual({ hours: 2 });
        expect(second).toEqual({ minutes: 90 });
    });

    it.each([
        [{ hours: 1.1 }, { minutes: 66 }],
        [{ seconds: 1.001 }, { milliseconds: 1001 }],
    ])("finds %j as long as %j", (first, second) => {
        expect(compareDurations({ first, second })).toBe(0);
    });
});
