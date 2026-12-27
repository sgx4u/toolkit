import { describe, expect, it } from "vitest";
import { getPercentile } from "../get-percentile/get-percentile.js";
import { getStandardDeviation } from "../get-standard-deviation/get-standard-deviation.js";
import { findOutliers } from "./find-outliers.js";
import type { OutlierMethodType } from "./find-outliers.type.js";

describe("findOutliers", () => {
    it("flags values outside Tukey fences with the default IQR method", () => {
        expect(findOutliers([1, 2, 3, 4, 5, 6, 7, 8, 9, 100])).toEqual([100]);
        expect(
            findOutliers({ array: [1, 2, 3, 4, 5, 6, 7, 8, 9, 100] }),
        ).toEqual([100]);
    });

    it("uses the same quartiles as getPercentile", () => {
        const array = [4, 8, 15, 16, 23, 42, 1, 90];
        const firstQuartile = getPercentile({
            array,
            percentile: 25,
        }) as number;
        const thirdQuartile = getPercentile({
            array,
            percentile: 75,
        }) as number;
        const range = thirdQuartile - firstQuartile;
        const expected = array.filter(
            (value) =>
                value < firstQuartile - 1.5 * range ||
                value > thirdQuartile + 1.5 * range,
        );

        expect(findOutliers(array)).toEqual(expected);
    });

    it("flags values whose sample z-score is above the threshold", () => {
        const array = [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 20];

        expect(findOutliers({ array, method: "z-score" })).toEqual([20]);
        expect(getStandardDeviation(array)).toBeGreaterThan(0);
    });

    it("flags nothing when the standard deviation is 0", () => {
        expect(
            findOutliers({ array: [5, 5, 5, 5], method: "z-score" }),
        ).toEqual([]);
    });

    it("flags nothing for a z-score test with fewer than two values", () => {
        expect(findOutliers({ array: [5], method: "z-score" })).toEqual([]);
    });

    it("returns an empty array for empty input", () => {
        expect(findOutliers([])).toEqual([]);
        expect(findOutliers({ array: [] })).toEqual([]);
        expect(findOutliers({ array: [], by: "n" })).toEqual([]);
    });

    it("keeps input order and returns the original items", () => {
        const array = [
            { n: 1 },
            { n: 100 },
            { n: 2 },
            { n: 3 },
            { n: 4 },
            { n: 5 },
            { n: 6 },
            { n: 7 },
            { n: 8 },
            { n: 9 },
        ];

        expect(findOutliers({ array, by: "n" })).toEqual([{ n: 100 }]);
        expect(
            findOutliers({
                array: ["a", "bbbbbbbbbb", "bb", "ccc", "dddd"],
                by: (item) => item.length,
            }),
        ).toEqual(["bbbbbbbbbb"]);
    });

    it("accepts a custom threshold", () => {
        const array = [1, 2, 3, 4, 5, 6, 7, 8, 9, 20];

        expect(findOutliers({ array, threshold: 0 })).toEqual(
            array.filter((value) => {
                const firstQuartile = getPercentile({
                    array,
                    percentile: 25,
                }) as number;
                const thirdQuartile = getPercentile({
                    array,
                    percentile: 75,
                }) as number;

                return value < firstQuartile || value > thirdQuartile;
            }),
        );
        expect(
            findOutliers({ array, method: "z-score", threshold: 10 }),
        ).toEqual([]);
    });

    it("throws RangeError for a negative or non-finite threshold", () => {
        for (const threshold of [-0.1, -1, Infinity, Number.NaN]) {
            expect(() => findOutliers({ array: [1, 2, 3], threshold })).toThrow(
                new RangeError(
                    `findOutliers: threshold must be a finite number of at least 0, received ${threshold}`,
                ),
            );
        }
    });

    it("does not mutate the input", () => {
        const array = [1, 2, 3, 100];

        findOutliers(array);

        expect(array).toEqual([1, 2, 3, 100]);
    });

    it("does not compile for an array that is not numbers without by", () => {
        const compileOnly = (): void => {
            // @ts-expect-error -- an array that is not numbers needs `by`
            findOutliers({ array: ["1", "2"] });
        };

        expect(compileOnly).toBeTypeOf("function");
    });

    it("takes a method that is only known at run time", () => {
        const methods: OutlierMethodType[] = ["iqr", "z-score"];
        for (const method of methods) {
            const found: number[] = findOutliers({
                array: [1, 2, 3, 2, 1, 100],
                method,
                threshold: 2,
            });
            expect(found).toEqual([100]);
        }
    });

    it("measures from the mean with a threshold of 3 for the z-score", () => {
        // The fences flag 100, whose z-score is only 2.82.
        const array = [1, 2, 3, 4, 5, 6, 7, 8, 9, 100];

        expect(findOutliers({ array, method: "z-score" })).toEqual([]);
        expect(
            findOutliers({ array, method: "z-score", threshold: 2.5 }),
        ).toEqual([100]);
    });

    it("flags no equal numbers whose mean is a rounding step off", () => {
        expect(
            findOutliers({ array: [0.1, 0.1, 0.1], method: "z-score" }),
        ).toEqual([]);
    });
});
