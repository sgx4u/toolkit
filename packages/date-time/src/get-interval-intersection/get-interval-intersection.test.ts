import { describe, expect, it } from "vitest";
import { getIntervalIntersection } from "./get-interval-intersection.js";

describe("getIntervalIntersection", () => {
    it("returns the overlap of two half-open intervals", () => {
        const overlap = getIntervalIntersection({
            first: { start: new Date(0), end: new Date(10) },
            second: { start: new Date(5), end: new Date(15) },
        });
        expect(overlap?.start.getTime()).toBe(5);
        expect(overlap?.end.getTime()).toBe(10);
        const contained = getIntervalIntersection({
            first: { start: new Date(0), end: new Date(20) },
            second: { start: new Date(4), end: new Date(9) },
        });
        expect(contained?.start.getTime()).toBe(4);
        expect(contained?.end.getTime()).toBe(9);
    });

    it("treats a shared endpoint as no overlap and clips a year boundary", () => {
        expect(
            getIntervalIntersection({
                first: { start: new Date(0), end: new Date(5) },
                second: { start: new Date(5), end: new Date(10) },
            }),
        ).toBeUndefined();
        expect(
            getIntervalIntersection({
                first: {
                    start: new Date("2026-12-31T00:00:00Z"),
                    end: new Date("2027-01-02T00:00:00Z"),
                },
                second: {
                    start: new Date("2026-12-01T00:00:00Z"),
                    end: new Date("2027-01-01T00:00:00Z"),
                },
            })?.end.toISOString(),
        ).toBe("2027-01-01T00:00:00.000Z");
        expect(
            getIntervalIntersection({
                first: {
                    start: new Date("2024-02-28T00:00:00Z"),
                    end: new Date("2024-03-02T00:00:00Z"),
                },
                second: {
                    start: new Date("2024-02-29T00:00:00Z"),
                    end: new Date("2024-03-01T00:00:00Z"),
                },
            })?.start.toISOString(),
        ).toBe("2024-02-29T00:00:00.000Z");
    });

    it("returns undefined when either side is not a valid interval", () => {
        expect(
            getIntervalIntersection({
                first: null as never,
                second: { start: new Date(0), end: new Date(1) },
            }),
        ).toBeUndefined();
        expect(
            getIntervalIntersection({
                first: { start: new Date(0), end: new Date(5) },
                second: { start: new Date(4), end: new Date(1) },
            }),
        ).toBeUndefined();
    });

    it("shares nothing with an empty interval", () => {
        expect(
            getIntervalIntersection({
                first: { start: new Date(5), end: new Date(5) },
                second: { start: new Date(0), end: new Date(10) },
            }),
        ).toBeUndefined();
    });

    it("does not reuse the input dates or mutate frozen inputs", () => {
        const firstStart = new Date(0);
        const firstEnd = new Date(10);
        const secondStart = new Date(5);
        const secondEnd = new Date(15);
        const input = Object.freeze({
            first: Object.freeze({ start: firstStart, end: firstEnd }),
            second: Object.freeze({ start: secondStart, end: secondEnd }),
        });
        const overlap = getIntervalIntersection(input);

        expect(overlap?.start).not.toBe(firstStart);
        expect(overlap?.end).not.toBe(firstEnd);
        expect(firstStart.getTime()).toBe(0);
        expect(secondEnd.getTime()).toBe(15);
    });

    it("reads strings and numbers, with a date-only string at midnight in the time zone", () => {
        const shared = getIntervalIntersection({
            first: { start: "2024-03-10", end: "2024-03-11" },
            second: { start: 0, end: "2024-03-11T12:00:00Z" },
            timeZone: "America/New_York",
        });

        expect(shared?.start.toISOString()).toBe("2024-03-10T05:00:00.000Z");
        expect(shared?.end.toISOString()).toBe("2024-03-11T04:00:00.000Z");
    });

    it("returns undefined for a time zone the runtime cannot use", () => {
        const interval = { start: new Date(0), end: new Date(5) };

        expect(
            getIntervalIntersection({
                first: interval,
                second: interval,
                timeZone: "Mars/Base",
            }),
        ).toBeUndefined();
    });
});
