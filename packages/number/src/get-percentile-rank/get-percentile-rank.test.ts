import { describe, expect, it } from "vitest";
import { getPercentile } from "../get-percentile/get-percentile.js";
import { getPercentileRank } from "./get-percentile-rank.js";

/** The data of the PERCENTRANK.INC example in Microsoft's Excel reference. */
const excelExample = [13, 12, 11, 8, 4, 3, 2, 1, 1, 1];

describe("getPercentileRank", () => {
    it.each([
        [2, 33.333],
        [4, 55.555],
        [8, 66.666],
        [5, 58.333],
    ])("matches Excel PERCENTRANK.INC for %s", (value, expected) => {
        // Excel cuts its result to three decimals of a fraction.
        expect(getPercentileRank({ array: excelExample, value })).toBeCloseTo(
            expected,
            2,
        );
    });

    it("gives 0 for the smallest number and 100 for the largest", () => {
        expect(getPercentileRank({ array: [3, 1, 2], value: 1 })).toBe(0);
        expect(getPercentileRank({ array: [3, 1, 2], value: 3 })).toBe(100);
    });

    it("gives 0 below every number and 100 above every number", () => {
        expect(getPercentileRank({ array: [3, 1, 2], value: -9 })).toBe(0);
        expect(getPercentileRank({ array: [3, 1, 2], value: 9 })).toBe(100);
        expect(
            getPercentileRank({
                array: [3, 1],
                value: Number.NEGATIVE_INFINITY,
            }),
        ).toBe(0);
    });

    it("takes the middle of the ranks of a repeated number", () => {
        expect(getPercentileRank({ array: [1, 2, 2, 2, 3], value: 2 })).toBe(
            50,
        );
        expect(getPercentileRank({ array: [1, 1, 3], value: 1 })).toBe(25);
    });

    it("gives 50 when every number equals the value", () => {
        expect(getPercentileRank({ array: [7], value: 7 })).toBe(50);
        expect(getPercentileRank({ array: [7, 7, 7], value: 7 })).toBe(50);
    });

    it("places a value beside a one-item array at an end", () => {
        expect(getPercentileRank({ array: [7], value: 6 })).toBe(0);
        expect(getPercentileRank({ array: [7], value: 8 })).toBe(100);
    });

    it("is the inverse of getPercentile", () => {
        const array = [15, 20, 35, 40, 50];
        for (const percentile of [0, 10, 25, 40, 63, 90, 100]) {
            const value = getPercentile({ array, percentile })!;

            expect(getPercentileRank({ array, value })).toBeCloseTo(
                percentile,
                10,
            );
        }
    });

    it("reads numbers with by and keeps the input order", () => {
        const scores = [{ score: 90 }, { score: 40 }, { score: 70 }];

        expect(
            getPercentileRank({ array: scores, by: "score", value: 70 }),
        ).toBe(50);
        expect(scores.map((entry) => entry.score)).toEqual([90, 40, 70]);
    });

    it("returns undefined for an empty array", () => {
        expect(getPercentileRank({ array: [], value: 1 })).toBeUndefined();
    });

    it("returns NaN for a value of NaN", () => {
        expect(
            getPercentileRank({ array: [1, 2], value: Number.NaN }),
        ).toBeNaN();
    });
});
