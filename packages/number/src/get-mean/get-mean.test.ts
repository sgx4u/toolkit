import { describe, expect, it } from "vitest";
import { getMean } from "./get-mean.js";

describe("getMean", () => {
    it("averages the numbers of a bare array", () => {
        expect(getMean([1, 2, 3, 4])).toBe(2.5);
        expect(getMean([-2, 2])).toBe(0);
    });

    it("accepts an arguments object", () => {
        expect(getMean({ array: [2, 4, 9] })).toBe(5);
    });

    it("returns undefined for an empty array", () => {
        expect(getMean([])).toBeUndefined();
        expect(getMean({ array: [], by: "n" })).toBeUndefined();
    });

    it("returns the only item of a one-item array", () => {
        expect(getMean([7])).toBe(7);
    });

    it("reads each number through a property key", () => {
        expect(getMean({ array: [{ n: 1 }, { n: 4 }], by: "n" })).toBe(2.5);
    });

    it("reads each number through a function of item, index and array", () => {
        expect(
            getMean({
                array: ["a", "bb", "cccc"],
                by: (item, index, array) => item.length + index - array.length,
            }),
        ).toBe((1 + 0 - 3 + (2 + 1 - 3) + (4 + 2 - 3)) / 3);
    });

    it("does not mutate the input", () => {
        const array = [3, 1, 2];

        getMean(array);

        expect(array).toEqual([3, 1, 2]);
    });

    it("does not compile for an array that is not numbers without by", () => {
        const compileOnly = (): void => {
            // @ts-expect-error -- an array that is not numbers needs `by`
            getMean(["1", "2"]);
            // @ts-expect-error -- an array that is not numbers needs `by`
            getMean({ array: [{ n: 1 }] });
        };

        expect(compileOnly).toBeTypeOf("function");
    });
});
