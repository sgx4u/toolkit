import { describe, expect, expectTypeOf, it } from "vitest";
import {
    binItems,
    downsampleSeries,
    findOutliers,
    getCorrelation,
    getGeometricMean,
    getHarmonicMean,
    getLinearRegression,
    getMean,
    getMedian,
    getMode,
    getPercentile,
    getPercentileRank,
    getProduct,
    getQuartiles,
    getRunningTotals,
    getStandardDeviation,
    getSum,
    getVariance,
    getWeightedMean,
    getZScore,
    normalizeValues,
} from "./index.js";
import type {
    GetWeightedMeanArgumentsType,
    NumberSelectorType,
    NumberSourceType,
} from "./index.js";

/** An item of the calls below. */
type RowType = { n: number };

describe("selector types", () => {
    it("takes any[] items with a key or a function", () => {
        /** Holds calls that only need to type check. */
        // eslint-disable-next-line @typescript-eslint/no-explicit-any -- as `JSON.parse` gives
        const compileOnly = (rows: any[]): void => {
            getSum({ array: rows, by: "n" });
            getProduct({ array: rows, by: "n" });
            getRunningTotals({ array: rows, by: "n" });
            getMean({ array: rows, by: "n" });
            getGeometricMean({ array: rows, by: "n" });
            getHarmonicMean({ array: rows, by: "n" });
            getMedian({ array: rows, by: "n" });
            getVariance({ array: rows, by: "n" });
            getStandardDeviation({ array: rows, by: "n" });
            getQuartiles({ array: rows, by: "n" });
            normalizeValues({ array: rows, by: "n" });
            findOutliers({ array: rows, by: "n" });
            getPercentile({ array: rows, by: "n", percentile: 50 });
            getPercentileRank({ array: rows, by: "n", value: 1 });
            getZScore({ array: rows, by: "n", value: 1 });
            binItems({ array: rows, by: "n", binCount: 2 });
            getMode({ array: rows, by: "n" });
            getCorrelation({ array: rows, x: "n", y: "n" });
            getLinearRegression({ array: rows, x: "n", y: "n" });
            downsampleSeries({ array: rows, x: "n", y: "n", count: 2 });
            getWeightedMean({ array: rows, value: "n", weight: "n" });
            getSum({ array: rows, by: (row) => row.n });
            getProduct({ array: rows, by: (row) => row.n });
            getRunningTotals({ array: rows, by: (row) => row.n });
            getMean({ array: rows, by: (row) => row.n });
            getGeometricMean({ array: rows, by: (row) => row.n });
            getHarmonicMean({ array: rows, by: (row) => row.n });
            getMedian({ array: rows, by: (row) => row.n });
            getVariance({ array: rows, by: (row) => row.n });
            getStandardDeviation({ array: rows, by: (row) => row.n });
            getQuartiles({ array: rows, by: (row) => row.n });
            normalizeValues({ array: rows, by: (row) => row.n });
            findOutliers({ array: rows, by: (row) => row.n });
            getPercentile({ array: rows, by: (row) => row.n, percentile: 50 });
            getPercentileRank({ array: rows, by: (row) => row.n, value: 1 });
            getZScore({ array: rows, by: (row) => row.n, value: 1 });
            binItems({ array: rows, by: (row) => row.n, binCount: 2 });
            getMode({ array: rows, by: (row) => row.n });
            getCorrelation({
                array: rows,
                x: (row) => row.n,
                y: (row) => row.n,
            });
            getLinearRegression({
                array: rows,
                x: (row) => row.n,
                y: (row) => row.n,
            });
            downsampleSeries({
                array: rows,
                x: (row) => row.n,
                y: (row) => row.n,
                count: 2,
            });
            getWeightedMean({
                array: rows,
                value: (row) => row.n,
                weight: (row) => row.n,
            });
        };

        expect(compileOnly).toBeTypeOf("function");
    });

    it("takes generic items with a function", () => {
        /** Holds calls that only need to type check. */
        const compileOnly = <Item extends RowType>(rows: Item[]): void => {
            getSum({ array: rows, by: (row) => row.n });
            getProduct({ array: rows, by: (row) => row.n });
            getRunningTotals({ array: rows, by: (row) => row.n });
            getMean({ array: rows, by: (row) => row.n });
            getGeometricMean({ array: rows, by: (row) => row.n });
            getHarmonicMean({ array: rows, by: (row) => row.n });
            getMedian({ array: rows, by: (row) => row.n });
            getVariance({ array: rows, by: (row) => row.n });
            getStandardDeviation({ array: rows, by: (row) => row.n });
            getQuartiles({ array: rows, by: (row) => row.n });
            normalizeValues({ array: rows, by: (row) => row.n });
            findOutliers({ array: rows, by: (row) => row.n });
            getPercentile({ array: rows, by: (row) => row.n, percentile: 50 });
            getPercentileRank({ array: rows, by: (row) => row.n, value: 1 });
            getZScore({ array: rows, by: (row) => row.n, value: 1 });
            binItems({ array: rows, by: (row) => row.n, binCount: 2 });
            getMode({ array: rows, by: (row) => row.n });
            getCorrelation({
                array: rows,
                x: (row) => row.n,
                y: (row) => row.n,
            });
            getLinearRegression({
                array: rows,
                x: (row) => row.n,
                y: (row) => row.n,
            });
            downsampleSeries({
                array: rows,
                x: (row) => row.n,
                y: (row) => row.n,
                count: 2,
            });
            getWeightedMean({
                array: rows,
                value: (row) => row.n,
                weight: (row) => row.n,
            });
        };

        expect(compileOnly).toBeTypeOf("function");
    });

    it("gives numbers for numbers passed in an arguments object", () => {
        /** Holds calls that only need to type check. */
        const compileOnly = (
            numbers: number[],
            fixed: readonly number[],
        ): void => {
            expectTypeOf(
                findOutliers({ array: numbers, method: "z-score" }),
            ).toEqualTypeOf<number[]>();
            expectTypeOf(
                findOutliers({ array: fixed, threshold: 2 }),
            ).toEqualTypeOf<number[]>();
        };

        expect(compileOnly).toBeTypeOf("function");
    });

    it("takes a forwarded NumberSourceType", () => {
        /** Holds calls that only need to type check. */
        const compileOnly = (source: NumberSourceType<RowType>): void => {
            getSum(source);
            getProduct(source);
            getRunningTotals(source);
            getMean(source);
            getGeometricMean(source);
            getHarmonicMean(source);
            getMedian(source);
            getVariance(source);
            getVariance({ ...source, sample: false });
            getStandardDeviation(source);
            getStandardDeviation({ ...source, sample: false });
            getQuartiles(source);
            normalizeValues(source);
            normalizeValues({ ...source, method: "z-score" });
            findOutliers(source);
            findOutliers({ ...source, method: "z-score" });
            getPercentile({ ...source, percentile: 50 });
            getPercentile({ ...source, percentile: 50, method: "nearest" });
            getPercentileRank({ ...source, value: 1 });
            getZScore({ ...source, value: 1 });
            binItems({ ...source, binCount: 2 });
        };

        expect(compileOnly).toBeTypeOf("function");
    });

    it("takes a forwarded generic NumberSourceType", () => {
        /** Holds calls that only need to type check. */
        const compileOnly = <Item>(source: NumberSourceType<Item>): void => {
            getSum(source);
            getProduct(source);
            getRunningTotals(source);
            getMean(source);
            getGeometricMean(source);
            getHarmonicMean(source);
            getMedian(source);
            getVariance(source);
            getVariance({ ...source, sample: false });
            getStandardDeviation(source);
            getStandardDeviation({ ...source, sample: false });
            getQuartiles(source);
            normalizeValues(source);
            normalizeValues({ ...source, method: "z-score" });
            findOutliers(source);
            findOutliers({ ...source, method: "z-score" });
            getPercentile({ ...source, percentile: 50 });
            getPercentile({ ...source, percentile: 50, method: "nearest" });
            getPercentileRank({ ...source, value: 1 });
            getZScore({ ...source, value: 1 });
            binItems({ ...source, binCount: 2 });
        };

        expect(compileOnly).toBeTypeOf("function");
    });

    it("takes forwarded arguments of getWeightedMean", () => {
        /** Holds calls that only need to type check. */
        const compileOnly = <Item>(
            rows: Item[],
            read: NumberSelectorType<Item>,
            forwarded: GetWeightedMeanArgumentsType<Item>,
            typed: GetWeightedMeanArgumentsType<RowType>,
        ): void => {
            getWeightedMean(forwarded);
            getWeightedMean(typed);
            getWeightedMean({ array: rows, value: read, weight: read });
            const built: GetWeightedMeanArgumentsType<Item> = {
                array: rows,
                value: read,
                weight: read,
            };
            getWeightedMean(built);
        };

        expect(compileOnly).toBeTypeOf("function");
    });
});
