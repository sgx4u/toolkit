import { describe, expect, it } from "vitest";
import { findClosestDate } from "../index.js";

describe("findClosestDate", () => {
    it("picks the earlier candidate when the distances match", () => {
        expect(
            findClosestDate({
                target: "2024-01-01T12:00:00Z",
                candidates: ["2024-01-01T00:00:00Z", "2024-01-02T00:00:00Z"],
            })?.toISOString(),
        ).toBe("2024-01-01T00:00:00.000Z");
        expect(
            findClosestDate({ target: "2024-01-01T00:00:00Z", candidates: [] }),
        ).toBeUndefined();
    });
});

describe("findClosestDate unusable instants", () => {
    const brokenClockDate = {
        [Symbol.toStringTag]: "Date",
        getTime(): number {
            throw new Error("broken clock");
        },
    };

    it.each([
        { scenario: "a NaN timestamp", target: Number.NaN },
        {
            scenario: "a timestamp past the largest date",
            target: 8_640_000_000_000_001,
        },
        { scenario: "an invalid Date", target: new Date(Number.NaN) },
        {
            scenario: "a date whose clock cannot be read",
            target: brokenClockDate,
        },
    ])("returns undefined when the target is $scenario", ({ target }) => {
        expect(
            findClosestDate({
                target: target as never,
                candidates: [new Date(0)],
            }),
        ).toBeUndefined();
    });
});
