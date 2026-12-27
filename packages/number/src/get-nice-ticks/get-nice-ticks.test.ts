import { describe, expect, it } from "vitest";
import { getNiceTicks } from "./get-nice-ticks.js";

describe("getNiceTicks", () => {
    it.each([
        [3, 97, undefined, [0, 20, 40, 60, 80, 100]],
        [0, 100, 10, [0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100]],
        [0, 0.3, 3, [0, 0.1, 0.2, 0.3]],
        [-7, 13, 4, [-10, -5, 0, 5, 10, 15]],
        [0, 1234, 5, [0, 200, 400, 600, 800, 1000, 1200, 1400]],
        [0, 8, 1, [0, 10]],
        [0, 34, 1, [0, 50]],
        [1e-7, 5e-7, 4, [1e-7, 2e-7, 3e-7, 4e-7, 5e-7]],
    ])("covers %d to %d", (start, end, count, ticks) => {
        expect(getNiceTicks({ start, end, ...(count && { count }) })).toEqual(
            ticks,
        );
    });

    it("gives one tick for equal bounds", () => {
        expect(getNiceTicks({ start: 7, end: 7 })).toEqual([7]);
    });

    it("takes a count of 1000", () => {
        const ticks = getNiceTicks({ start: 0, end: 1000, count: 1000 })!;

        expect(ticks).toHaveLength(1001);
        expect([ticks[0], ticks[1], ticks.at(-1)]).toEqual([0, 1, 1000]);
    });

    it("covers very close ranges", () => {
        for (const [start, end] of [
            [1, 1 + Number.EPSILON],
            [5.1, 0.1 * 51],
        ] as const) {
            const ticks = getNiceTicks({ start, end })!;
            expect(ticks[0]).toBeLessThanOrEqual(start);
            expect(ticks.at(-1)).toBeGreaterThanOrEqual(end);
            expect(new Set(ticks).size).toBe(ticks.length);
            expect(ticks.length).toBeLessThan(30);
        }
    });

    it.each([
        { start: 1, end: 0 },
        { start: Number.NaN, end: 1 },
        { start: 0, end: Infinity },
        { start: Infinity, end: Infinity },
        { start: 0, end: 1, count: 0 },
        { start: 0, end: 1, count: 1.5 },
        { start: 0, end: 1, count: 1001 },
        { start: 0, end: 5e-324 },
        { start: 0, end: Number.MAX_VALUE },
        { start: -1e308, end: 1e308 },
    ])("refuses %j", (input) => {
        expect(getNiceTicks(input)).toBeUndefined();
    });
});
