import { describe, expect, it } from "vitest";
import { getStandardDeviation } from "./get-standard-deviation.js";

describe("getStandardDeviation", () => {
    it("returns the sample standard deviation by default", () => {
        expect(getStandardDeviation([1, 2, 3])).toBe(1);
        expect(getStandardDeviation([2, 4, 4, 4, 5, 5, 7, 9])).toBeCloseTo(
            Math.sqrt(32 / 7),
            12,
        );
    });

    it("accepts an arguments object", () => {
        expect(getStandardDeviation({ array: [1, 2, 3] })).toBe(1);
        expect(getStandardDeviation({ array: [1, 2, 3], sample: true })).toBe(
            1,
        );
    });

    it("returns the population standard deviation for sample false", () => {
        expect(
            getStandardDeviation({
                array: [2, 4, 4, 4, 5, 5, 7, 9],
                sample: false,
            }),
        ).toBeCloseTo(2, 12);
    });

    it("returns undefined for an empty array", () => {
        expect(getStandardDeviation([])).toBeUndefined();
        expect(
            getStandardDeviation({ array: [], sample: false }),
        ).toBeUndefined();
    });

    it("needs two items for the sample standard deviation", () => {
        expect(getStandardDeviation([5])).toBeUndefined();
        expect(getStandardDeviation([5, 7])).toBeCloseTo(Math.SQRT2, 12);
    });

    it("gives 0 for one item with sample false", () => {
        expect(getStandardDeviation({ array: [5], sample: false })).toBe(0);
    });

    it("reads each number through a property key", () => {
        expect(
            getStandardDeviation({
                array: [{ n: 1 }, { n: 2 }, { n: 3 }],
                by: "n",
            }),
        ).toBe(1);
    });

    it("reads each number through a function of item, index and array", () => {
        expect(
            getStandardDeviation({
                array: ["a", "bb", "ccc"],
                by: (item, index, array) => item.length + index - array.length,
            }),
        ).toBe(2);
    });

    it("does not mutate the input", () => {
        const array = [3, 1, 2];

        getStandardDeviation(array);

        expect(array).toEqual([3, 1, 2]);
    });

    it("does not compile for an array that is not numbers without by", () => {
        const compileOnly = (): void => {
            // @ts-expect-error -- an array that is not numbers needs `by`
            getStandardDeviation(["1", "2"]);
            // @ts-expect-error -- an array that is not numbers needs `by`
            getStandardDeviation({ array: [{ n: 1 }], sample: false });
        };

        expect(compileOnly).toBeTypeOf("function");
    });
});
