import { describe, expect, it } from "vitest";
import { findClosestDateIndex } from "./find-closest-date-index.js";

describe("findClosestDateIndex", () => {
    it("matches every example", () => {
        expect(
            findClosestDateIndex({
                target: "2024-01-01T12:00:00Z",
                candidates: ["2024-01-02T00:00:00Z", "2024-01-01T00:00:00Z"],
            }),
        ).toBe(1);
        expect(
            findClosestDateIndex({
                target: "2024-01-01T00:00:00Z",
                candidates: [],
            }),
        ).toBe(-1);
    });

    it("keeps the first index of equal candidates", () => {
        expect(
            findClosestDateIndex({
                target: "2024-01-01T00:00:00Z",
                candidates: [
                    "2024-01-01T00:00:00Z",
                    "2024-01-01T00:00:00.000Z",
                ],
            }),
        ).toBe(0);
    });

    it("returns undefined for an unusable value or zone", () => {
        expect(
            findClosestDateIndex({
                target: "2024-02-30",
                candidates: ["2024-01-01T00:00:00Z"],
                timeZone: "UTC",
            }),
        ).toBeUndefined();
        expect(
            findClosestDateIndex({
                target: "2024-01-01",
                candidates: ["2024-01-02"],
                timeZone: "Mars/Base",
            }),
        ).toBeUndefined();
    });

    it("does not mutate the input array", () => {
        const candidates = Object.freeze([
            "2024-01-02T00:00:00Z",
            "2024-01-01T00:00:00Z",
        ]);

        expect(
            findClosestDateIndex({
                target: "2024-01-01T12:00:00Z",
                candidates,
            }),
        ).toBe(1);
        expect(candidates).toEqual([
            "2024-01-02T00:00:00Z",
            "2024-01-01T00:00:00Z",
        ]);
    });
});
