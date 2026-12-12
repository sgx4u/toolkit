import { describe, expect, it } from "vitest";
import { isBetween } from "../index.js";

describe("isBetween", () => {
    it("includes both ends unless an option says otherwise", () => {
        expect(
            isBetween({
                date: "2024-01-01T00:00:00Z",
                start: "2024-01-01T00:00:00Z",
                end: "2024-01-02T00:00:00Z",
            }),
        ).toBe(true);
        expect(
            isBetween({
                date: "2024-01-01T00:00:00Z",
                start: "2024-01-01T00:00:00Z",
                end: "2024-01-02T00:00:00Z",
                includeStart: false,
            }),
        ).toBe(false);
        expect(
            isBetween({
                date: "2024-01-03T00:00:00Z",
                start: "2024-01-02T00:00:00Z",
                end: "2024-01-01T00:00:00Z",
            }),
        ).toBe(false);
    });
});

describe("isBetween unusable dates and exclusive end", () => {
    it.each([
        {
            scenario: "date",
            date: "nope",
            start: "2026-01-01T00:00:00Z",
            end: "2026-01-02T00:00:00Z",
        },
        {
            scenario: "start",
            date: "2026-01-01T12:00:00Z",
            start: "nope",
            end: "2026-01-02T00:00:00Z",
        },
        {
            scenario: "end",
            date: "2026-01-01T12:00:00Z",
            start: "2026-01-01T00:00:00Z",
            end: "nope",
        },
    ])(
        "returns false when the $scenario is not a date",
        ({ date, start, end }) => {
            expect(isBetween({ date, start, end })).toBe(false);
        },
    );

    it("includes the end instant by default and excludes it when includeEnd is false", () => {
        const range = {
            start: "2026-01-01T00:00:00Z",
            end: "2026-01-02T00:00:00Z",
        };
        expect(isBetween({ date: range.end, ...range })).toBe(true);
        expect(
            isBetween({ date: range.end, ...range, includeEnd: false }),
        ).toBe(false);
    });
});

describe("isBetween date-only strings", () => {
    it("reads them as midnight in timeZone", () => {
        const range = { start: "2026-01-01", end: "2026-01-02" };

        expect(
            isBetween({
                date: "2025-12-31T16:00:00Z",
                ...range,
                timeZone: "Asia/Tokyo",
            }),
        ).toBe(true);
        expect(
            isBetween({
                date: "2025-12-31T16:00:00Z",
                ...range,
                timeZone: "UTC",
            }),
        ).toBe(false);
        expect(() =>
            isBetween({ date: 0, ...range, timeZone: "Mars/Base" }),
        ).toThrow(RangeError);
    });
});
