import { describe, expect, it } from "vitest";
import { clampDate } from "../index.js";

describe("clampDate", () => {
    it("limits a date and returns undefined for an inverted range", () => {
        expect(
            clampDate({
                date: "2024-01-10T00:00:00Z",
                start: "2024-01-01T00:00:00Z",
                end: "2024-01-05T00:00:00Z",
            })?.toISOString(),
        ).toBe("2024-01-05T00:00:00.000Z");
        expect(
            clampDate({
                date: "2024-01-03T00:00:00Z",
                start: "2024-01-05T00:00:00Z",
                end: "2024-01-01T00:00:00Z",
            }),
        ).toBeUndefined();
    });

    it("returns undefined for a bad date", () => {
        expect(
            clampDate({
                date: "nope",
                start: "2024-01-01T00:00:00Z",
                end: "2024-01-05T00:00:00Z",
            }),
        ).toBeUndefined();
    });
});

describe("clampDate bounds", () => {
    it.each([
        {
            scenario: "before the start",
            date: "2026-01-01T00:00:00Z",
            expected: "2026-02-01T00:00:00.000Z",
        },
        {
            scenario: "after the end",
            date: "2026-12-01T00:00:00Z",
            expected: "2026-03-01T00:00:00.000Z",
        },
        {
            scenario: "inside the range",
            date: "2026-02-15T00:00:00Z",
            expected: "2026-02-15T00:00:00.000Z",
        },
    ])(
        "returns the right date when the date is $scenario",
        ({ date, expected }) => {
            expect(
                clampDate({
                    date,
                    start: "2026-02-01T00:00:00Z",
                    end: "2026-03-01T00:00:00Z",
                })?.toISOString(),
            ).toBe(expected);
        },
    );
});
