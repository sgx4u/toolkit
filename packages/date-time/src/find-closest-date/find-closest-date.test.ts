import { describe, expect, it } from "vitest";
import { findClosestDate } from "./find-closest-date.js";

describe("findClosestDate", () => {
    it("matches every example", () => {
        expect(
            findClosestDate({
                target: "2024-01-01T12:00:00Z",
                candidates: ["2024-01-01T00:00:00Z", "2024-01-02T00:00:00Z"],
            })?.toISOString(),
        ).toBe("2024-01-01T00:00:00.000Z");
        expect(
            findClosestDate({
                target: "2024-01-01T00:00:00Z",
                candidates: [],
            }),
        ).toBeUndefined();
    });

    it("picks the earlier candidate on a tie and the first equal instant", () => {
        expect(
            findClosestDate({
                target: "2024-01-01T12:00:00Z",
                candidates: ["2024-01-02T00:00:00Z", "2024-01-01T00:00:00Z"],
            })?.toISOString(),
        ).toBe("2024-01-01T00:00:00.000Z");
        expect(
            findClosestDate({
                target: "2024-01-01T00:00:00Z",
                candidates: [
                    "2024-01-01T00:00:00.000Z",
                    "2024-01-01T00:00:00Z",
                ],
            })?.toISOString(),
        ).toBe("2024-01-01T00:00:00.000Z");
    });

    it("returns undefined for an unusable value or zone", () => {
        expect(
            findClosestDate({
                target: "2024-02-30",
                candidates: ["2024-01-01T00:00:00Z"],
                timeZone: "UTC",
            }),
        ).toBeUndefined();
        expect(
            findClosestDate({
                target: "2024-01-01T00:00:00Z",
                candidates: ["2024-02-30"],
                timeZone: "UTC",
            }),
        ).toBeUndefined();
        expect(
            findClosestDate({
                target: "2024-01-01",
                candidates: ["2024-01-02"],
                timeZone: "Mars/Base",
            }),
        ).toBeUndefined();
    });

    it("does not mutate the input array or dates", () => {
        const target = new Date("2024-01-01T12:00:00Z");
        const first = new Date("2024-01-01T00:00:00Z");
        const candidates = Object.freeze([first]);
        const times = [target.getTime(), first.getTime()];

        const result = findClosestDate({ target, candidates });
        expect(result).not.toBe(first);
        expect(candidates).toEqual([first]);
        expect([target.getTime(), first.getTime()]).toEqual(times);
    });
});
