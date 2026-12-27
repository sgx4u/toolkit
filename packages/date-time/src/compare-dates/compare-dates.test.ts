import { describe, expect, it } from "vitest";
import { compareDates } from "./compare-dates.js";

describe("compareDates", () => {
    it("matches every example", () => {
        expect(
            compareDates({
                first: "2024-01-02T00:00:00Z",
                second: "2024-01-01T00:00:00Z",
            }),
        ).toBe(1);
        expect(
            compareDates({
                first: "2024-06-15T12:00:00.000Z",
                second: "2024-06-15T12:00:00.000Z",
            }),
        ).toBe(0);
        expect(
            compareDates({
                first: "2024-01-01T00:00:00Z",
                second: "2024-01-02T00:00:00Z",
            }),
        ).toBe(-1);
    });

    it("treats a Date and an ISO string of the same instant as equal", () => {
        expect(
            compareDates({
                first: new Date("2024-06-15T12:00:00.000Z"),
                second: "2024-06-15T12:00:00.000Z",
            }),
        ).toBe(0);
        expect(
            compareDates({
                first: "2024-06-15",
                second: "2024-06-15T00:00:00Z",
                timeZone: "UTC",
            }),
        ).toBe(0);
    });

    it("returns undefined for an unusable date or zone", () => {
        expect(
            compareDates({
                first: "2024-02-30",
                second: "2024-01-01T00:00:00Z",
                timeZone: "UTC",
            }),
        ).toBeUndefined();
        expect(
            compareDates({
                first: "2024-01-01T00:00:00Z",
                second: new Date(Number.NaN),
            }),
        ).toBeUndefined();
        expect(
            compareDates({
                first: "2024-01-01",
                second: "2024-01-02",
                timeZone: "Mars/Base",
            }),
        ).toBeUndefined();
    });

    it("does not mutate the input dates", () => {
        const first = new Date("2024-01-02T00:00:00Z");
        const second = new Date("2024-01-01T00:00:00Z");
        const times = [first.getTime(), second.getTime()];

        expect(compareDates({ first, second })).toBe(1);
        expect([first.getTime(), second.getTime()]).toEqual(times);
    });
});
