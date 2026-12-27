import { describe, expect, it } from "vitest";
import { getVariance } from "./get-variance.js";

describe("getVariance", () => {
    it("returns the sample variance by default", () => {
        expect(getVariance([1, 2, 3])).toBe(1);
        expect(getVariance([2, 4, 4, 4, 5, 5, 7, 9])).toBeCloseTo(32 / 7, 12);
    });

    it("accepts an arguments object", () => {
        expect(getVariance({ array: [1, 2, 3] })).toBe(1);
        expect(getVariance({ array: [1, 2, 3], sample: true })).toBe(1);
    });

    it("returns the population variance for sample false", () => {
        expect(getVariance({ array: [1, 2, 3], sample: false })).toBeCloseTo(
            2 / 3,
            12,
        );
        expect(
            getVariance({ array: [2, 4, 4, 4, 5, 5, 7, 9], sample: false }),
        ).toBeCloseTo(4, 12);
    });

    it("returns undefined for an empty array", () => {
        expect(getVariance([])).toBeUndefined();
        expect(getVariance({ array: [], sample: false })).toBeUndefined();
    });

    it("needs two items for the sample variance", () => {
        expect(getVariance([5])).toBeUndefined();
        expect(getVariance({ array: [5], sample: true })).toBeUndefined();
        expect(getVariance([5, 7])).toBe(2);
    });

    it("gives 0 for one item with sample false", () => {
        expect(getVariance({ array: [5], sample: false })).toBe(0);
    });

    it("gives exactly 0 for equal numbers", () => {
        expect(getVariance([0.1, 0.1, 0.1])).toBe(0);
        expect(getVariance({ array: [3.3, 3.3, 3.3], sample: false })).toBe(0);
    });

    it("stays accurate for numbers that share a large offset", () => {
        expect(getVariance([1e13 + 1, 1e13 + 2, 1e13 + 3])).toBe(1);
    });

    it("reads each number through a property key", () => {
        expect(
            getVariance({ array: [{ n: 1 }, { n: 2 }, { n: 3 }], by: "n" }),
        ).toBe(1);
    });

    it("reads each number through a function of item, index and array", () => {
        expect(
            getVariance({
                array: ["a", "bb", "ccc"],
                by: (item, index, array) => item.length + index - array.length,
            }),
        ).toBe(4);
    });

    it("does not mutate the input", () => {
        const array = [3, 1, 2];

        getVariance(array);

        expect(array).toEqual([3, 1, 2]);
    });

    it("does not compile for an array that is not numbers without by", () => {
        /** Holds calls that only need to type check. */
        const compileOnly = (): void => {
            // @ts-expect-error -- an array that is not numbers needs `by`
            getVariance(["1", "2"]);
            // @ts-expect-error -- an array that is not numbers needs `by`
            getVariance({ array: [{ n: 1 }], sample: false });
        };

        expect(compileOnly).toBeTypeOf("function");
    });
});
