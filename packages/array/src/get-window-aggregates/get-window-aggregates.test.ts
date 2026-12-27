import { describe, expect, it } from "vitest";
import { getWindowAggregates } from "./get-window-aggregates.js";

describe("getWindowAggregates", () => {
    it("sums each window", () => {
        expect(
            getWindowAggregates({
                array: [1, 2, 3, 4],
                size: 2,
                step: 2,
                aggregate: "sum",
            }),
        ).toEqual([
            { start: 0, end: 2, items: [1, 2], value: 3 },
            { start: 2, end: 4, items: [3, 4], value: 7 },
        ]);
    });

    it("slides by 1 and returns only full windows by default", () => {
        const result = getWindowAggregates({
            array: [1, 2, 3],
            size: 2,
            aggregate: "sum",
        });

        expect(result.map(({ value }) => value)).toEqual([3, 5]);
        expect(result.map(({ start, end }) => [start, end])).toEqual([
            [0, 2],
            [1, 3],
        ]);
    });

    it("keeps the short windows at the end when partial is true", () => {
        const result = getWindowAggregates({
            array: [1, 2, 3],
            size: 2,
            aggregate: "sum",
            partial: true,
        });

        expect(result.map(({ value }) => value)).toEqual([3, 5, 3]);
        expect(result.at(-1)).toEqual({
            start: 2,
            end: 3,
            items: [3],
            value: 3,
        });
    });

    it("computes the mean, min and max of each window", () => {
        const array = [4, 1, 3, 2];
        /** Gets the value of each window for a named aggregate. */
        const values = (aggregate: "mean" | "min" | "max"): number[] =>
            getWindowAggregates({ array, size: 2, aggregate }).map(
                ({ value }) => value,
            );

        expect(values("mean")).toEqual([2.5, 2, 2.5]);
        expect(values("min")).toEqual([1, 1, 2]);
        expect(values("max")).toEqual([4, 3, 3]);
    });

    it("keeps the extremes of negative numbers", () => {
        const array = [-1, -5, -3];

        expect(
            getWindowAggregates({ array, size: 3, aggregate: "min" })[0]?.value,
        ).toBe(-5);
        expect(
            getWindowAggregates({ array, size: 3, aggregate: "max" })[0]?.value,
        ).toBe(-1);
    });

    it("calls a function aggregate with the items of each window", () => {
        const result = getWindowAggregates({
            array: ["a", "bb", "ccc", "d"],
            size: 2,
            step: 2,
            aggregate: (items) => items.join("+"),
        });

        expect(result).toEqual([
            { start: 0, end: 2, items: ["a", "bb"], value: "a+bb" },
            { start: 2, end: 4, items: ["ccc", "d"], value: "ccc+d" },
        ]);
    });

    it("returns no windows when none fit or the array is empty", () => {
        expect(
            getWindowAggregates({
                array: [1],
                size: 2,
                aggregate: "sum",
            }),
        ).toEqual([]);
        expect(
            getWindowAggregates({ array: [], size: 2, aggregate: "sum" }),
        ).toEqual([]);
    });

    it("returns new item arrays and does not mutate the input", () => {
        const array = [1, 2, 3];
        const result = getWindowAggregates({
            array,
            size: 3,
            aggregate: "sum",
        });

        expect(array).toEqual([1, 2, 3]);
        expect(result[0]?.items).toEqual([1, 2, 3]);
        expect(result[0]?.items).not.toBe(array);
    });

    it("throws RangeError when size or step is not a positive integer", () => {
        expect(() =>
            getWindowAggregates({ array: [1], size: 0, aggregate: "sum" }),
        ).toThrow("getWindowAggregates: size must be a positive integer");
        expect(() =>
            getWindowAggregates({
                array: [1],
                size: 1,
                step: 1.5,
                aggregate: "sum",
            }),
        ).toThrow(RangeError);
    });

    it("computes a long moving window over a large array", () => {
        const array = Array.from({ length: 10_000 }, () => 1);
        const windows = getWindowAggregates({
            array,
            size: 200,
            aggregate: "sum",
        });

        expect(windows).toHaveLength(9801);
        expect(windows.at(-1)).toMatchObject({ start: 9800, value: 200 });
    });
});
