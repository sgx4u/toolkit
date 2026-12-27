import { describe, expect, it } from "vitest";
import { getMedian } from "./get-median.js";

describe("getMedian", () => {
    it("returns the middle number for an odd count", () => {
        expect(getMedian([3, 1, 2])).toBe(2);
        expect(getMedian([9, -4, 7, 1, 5])).toBe(5);
    });

    it("returns the mean of the two middle numbers for an even count", () => {
        expect(getMedian([1, 2, 3, 4])).toBe(2.5);
        expect(getMedian([10, 0])).toBe(5);
    });

    it("accepts an arguments object", () => {
        expect(getMedian({ array: [3, 1, 2] })).toBe(2);
    });

    it("sorts numerically, not as text", () => {
        expect(getMedian([10, 9, 100])).toBe(10);
    });

    it("returns undefined for an empty array", () => {
        expect(getMedian([])).toBeUndefined();
        expect(getMedian({ array: [], by: "n" })).toBeUndefined();
    });

    it("returns the only item of a one-item array", () => {
        expect(getMedian([7])).toBe(7);
    });

    it("handles equal numbers", () => {
        expect(getMedian([2, 2, 2, 2])).toBe(2);
        expect(getMedian([1, 1, 5])).toBe(1);
    });

    it("reads each number through a property key", () => {
        expect(
            getMedian({ array: [{ n: 5 }, { n: 1 }, { n: 3 }], by: "n" }),
        ).toBe(3);
    });

    it("reads each number through a function of item, index and array", () => {
        expect(
            getMedian({
                array: ["ccc", "a", "bb", "dddd"],
                by: (item, index, array) => item.length + index - array.length,
            }),
        ).toBe(-0.5);
    });

    it("does not mutate the input", () => {
        const array = [3, 1, 2];

        getMedian(array);

        expect(array).toEqual([3, 1, 2]);
    });

    it("does not compile for an array that is not numbers without by", () => {
        const compileOnly = (): void => {
            // @ts-expect-error -- an array that is not numbers needs `by`
            getMedian(["1", "2"]);
            // @ts-expect-error -- an array that is not numbers needs `by`
            getMedian({ array: [{ n: 1 }] });
        };

        expect(compileOnly).toBeTypeOf("function");
    });
});
