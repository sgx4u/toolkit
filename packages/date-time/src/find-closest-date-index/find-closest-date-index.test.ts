import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { findClosestDate, findClosestDateIndex } from "../index.js";

const brokenClockDate = {
    [Symbol.toStringTag]: "Date",
    getTime(): number {
        throw new Error("broken clock");
    },
};

const unusableTargets = [
    { scenario: "an unparseable string", target: "nope" },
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
] as const;

describe("findClosestDateIndex", () => {
    it("returns the index of the nearer candidate", () => {
        expect(
            findClosestDateIndex({
                target: "2024-01-01T12:00:00Z",
                candidates: ["2024-01-02T00:00:00Z", "2024-01-01T00:00:00Z"],
            }),
        ).toBe(1);
    });

    it("returns 0 when the first candidate is nearest", () => {
        expect(
            findClosestDateIndex({
                target: "2024-01-01T12:00:00Z",
                candidates: ["2024-01-01T00:00:00Z", "2024-01-02T00:00:00Z"],
            }),
        ).toBe(0);
    });

    it("returns 0 for a single candidate", () => {
        expect(
            findClosestDateIndex({
                target: "2024-01-01T12:00:00Z",
                candidates: ["2024-01-02T00:00:00Z"],
            }),
        ).toBe(0);
    });

    it("returns the matching index when the target is already in the list", () => {
        expect(
            findClosestDateIndex({
                target: "2024-01-02T00:00:00Z",
                candidates: ["2024-01-01T00:00:00Z", "2024-01-02T00:00:00Z"],
            }),
        ).toBe(1);
    });

    it("picks the earlier candidate when the distances match", () => {
        expect(
            findClosestDateIndex({
                target: "2024-01-01T12:00:00Z",
                candidates: ["2024-01-02T00:00:00Z", "2024-01-01T00:00:00Z"],
            }),
        ).toBe(1);
    });

    it("keeps the first index when two candidates are the same instant", () => {
        expect(
            findClosestDateIndex({
                target: "2024-01-01T12:00:00Z",
                candidates: ["2024-01-01T00:00:00Z", "2024-01-01T00:00:00Z"],
            }),
        ).toBe(0);
    });

    it("returns -1 for an empty list", () => {
        expect(
            findClosestDateIndex({
                target: "2024-01-01T12:00:00Z",
                candidates: [],
            }),
        ).toBe(-1);
    });

    it("does not reorder the candidates", () => {
        const candidates = ["2024-01-02T00:00:00Z", "2024-01-01T00:00:00Z"];
        findClosestDateIndex({
            target: "2024-01-01T12:00:00Z",
            candidates,
        });
        expect(candidates).toEqual([
            "2024-01-02T00:00:00Z",
            "2024-01-01T00:00:00Z",
        ]);
    });
});

describe("findClosestDateIndex unusable instants", () => {
    it.each(unusableTargets)(
        "returns undefined when the target is $scenario",
        ({ target }) => {
            expect(
                findClosestDateIndex({
                    target: target as never,
                    candidates: [new Date(0)],
                }),
            ).toBeUndefined();
        },
    );

    it("returns undefined when the target is invalid and the list is empty", () => {
        expect(
            findClosestDateIndex({
                target: "nope",
                candidates: [],
            }),
        ).toBeUndefined();
    });

    it("returns undefined when a candidate is not a real date", () => {
        expect(
            findClosestDateIndex({
                target: "2026-01-01T00:00:00Z",
                candidates: ["2026-01-02T00:00:00Z", "nope"],
            }),
        ).toBeUndefined();
    });

    it("throws a TypeError when candidates is not an array", () => {
        expect(() =>
            findClosestDateIndex({
                target: "2024-01-01T12:00:00Z",
                candidates: "x" as unknown as string[],
            }),
        ).toThrow(TypeError);
    });
});

describe("findClosestDateIndex agreement with findClosestDate", () => {
    it("returns the index of the same candidate findClosestDate returns", () => {
        const target = "2024-01-01T12:00:00Z";
        const candidates = ["2024-01-02T00:00:00Z", "2024-01-01T00:00:00Z"];
        const closest = findClosestDate({ target, candidates });
        const index = findClosestDateIndex({ target, candidates });
        expect(index).toBe(1);
        expect(closest?.toISOString()).toBe(
            new Date(candidates[index ?? -1] as string).toISOString(),
        );
    });

    it("agrees with findClosestDate for every finite target and candidate list", () => {
        const finiteInstant = fc.integer({
            min: Date.UTC(1900, 0, 1),
            max: Date.UTC(2100, 0, 1),
        });

        fc.assert(
            fc.property(
                finiteInstant,
                fc.array(finiteInstant, { maxLength: 12 }),
                (targetTime, candidateTimes) => {
                    const target = new Date(targetTime);
                    const candidates = candidateTimes.map(
                        (value) => new Date(value),
                    );
                    const closest = findClosestDate({ target, candidates });
                    const index = findClosestDateIndex({ target, candidates });
                    if (candidates.length === 0) {
                        expect(closest).toBeUndefined();
                        expect(index).toBe(-1);
                        return;
                    }

                    expect(index).toBeGreaterThanOrEqual(0);
                    expect(closest?.getTime()).toBe(
                        candidates[index ?? -1]?.getTime(),
                    );
                },
            ),
            { numRuns: 40, seed: 20_261_130 },
        );
    });
});
