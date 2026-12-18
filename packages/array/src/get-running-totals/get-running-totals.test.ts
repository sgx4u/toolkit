import { describe, expect, it } from "vitest";
import { getRunningTotals } from "./get-running-totals.js";

describe("getRunningTotals", () => {
    it("returns the total after each number of a bare array", () => {
        expect(getRunningTotals([1, 2, 3])).toEqual([1, 3, 6]);
        expect(getRunningTotals([5, -5, 2.5])).toEqual([5, 0, 2.5]);
    });

    it("accepts an arguments object", () => {
        expect(getRunningTotals({ array: [1, 2, 3] })).toEqual([1, 3, 6]);
    });

    it("returns an empty array for an empty array", () => {
        expect(getRunningTotals([])).toEqual([]);
        expect(getRunningTotals({ array: [], by: "n" })).toEqual([]);
    });

    it("returns the only item of a one-item array", () => {
        expect(getRunningTotals([7])).toEqual([7]);
    });

    it("reads each number through a property key", () => {
        expect(
            getRunningTotals({ array: [{ n: 1 }, { n: 4 }], by: "n" }),
        ).toEqual([1, 5]);
    });

    it("reads each number through a function of item, index and array", () => {
        expect(
            getRunningTotals({
                array: ["a", "bb", "ccc"],
                by: (item, index, array) =>
                    item.length * (index + array.length),
            }),
        ).toEqual([3, 11, 26]);
    });

    it("adds in order with plain floating-point arithmetic", () => {
        expect(getRunningTotals([0.1, 0.2])).toEqual([0.1, 0.1 + 0.2]);
    });

    it("does not mutate the input and returns a new array", () => {
        const array = [3, 1, 2];

        const totals = getRunningTotals(array);

        expect(array).toEqual([3, 1, 2]);
        expect(totals).not.toBe(array);
    });

    it("does not compile for an array that is not numbers without by", () => {
        const compileOnly = (): void => {
            // @ts-expect-error -- an array that is not numbers needs `by`
            getRunningTotals(["1", "2"]);
            // @ts-expect-error -- an array that is not numbers needs `by`
            getRunningTotals({ array: [{ n: 1 }] });
        };

        expect(compileOnly).toBeTypeOf("function");
    });
});
