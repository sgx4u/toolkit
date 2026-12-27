import { describe, expect, it } from "vitest";
import { getHarmonicMean } from "./get-harmonic-mean.js";

describe("getHarmonicMean", () => {
    it("gives the item back for one item or equal items", () => {
        for (const value of [0.9, 123.456, 0.1, 10]) {
            expect(getHarmonicMean([value])).toBe(value);
            expect(getHarmonicMean([value, value, value])).toBe(value);
        }
    });

    it("reads a long array without spreading it", () => {
        expect(getHarmonicMean(Array.from({ length: 200_000 }, () => 2))).toBe(
            2,
        );
    });

    it("returns the harmonic mean of a bare array", () => {
        expect(getHarmonicMean([1, 2, 4])).toBe(1.7142857142857142);
        expect(getHarmonicMean([1, 2, 3])).toBeCloseTo(1.6363636363636365, 12);
        expect(getHarmonicMean([1.5, 2.5, 3.5])).toBeCloseTo(
            2.2183098591549295,
            12,
        );
        expect(getHarmonicMean([1, 2, 3, 4])).toBeCloseTo(1.92, 12);
    });

    it("accepts an arguments object", () => {
        expect(getHarmonicMean({ array: [1, 2, 4] })).toBe(1.7142857142857142);
    });

    it("returns undefined for an empty array", () => {
        expect(getHarmonicMean([])).toBeUndefined();
        expect(getHarmonicMean({ array: [], by: "n" })).toBeUndefined();
    });

    it("returns the only item of a one-item array", () => {
        expect(getHarmonicMean([7])).toBe(7);
    });

    it("returns 0 when any value is 0", () => {
        expect(getHarmonicMean([1, 0, 4])).toBe(0);
        expect(getHarmonicMean([0])).toBe(0);
        expect(getHarmonicMean([0, 0])).toBe(0);
        expect(getHarmonicMean([5, 0, -0])).toBe(0);
    });

    it("returns undefined when any value is negative", () => {
        expect(getHarmonicMean([-1, 2])).toBeUndefined();
        expect(getHarmonicMean([-1, 0, 2])).toBeUndefined();
        expect(getHarmonicMean([-4])).toBeUndefined();
    });

    it("reads each number through a property key", () => {
        expect(getHarmonicMean({ array: [{ n: 1 }, { n: 3 }], by: "n" })).toBe(
            1.5,
        );
    });

    it("reads each number through a function of item, index and array", () => {
        expect(
            getHarmonicMean({
                array: ["a", "bbb"],
                by: (item) => item.length,
            }),
        ).toBe(1.5);
    });

    it("does not mutate the input", () => {
        const array = [3, 1, 2];

        getHarmonicMean(array);

        expect(array).toEqual([3, 1, 2]);
    });

    it("does not compile for an array that is not numbers without by", () => {
        const compileOnly = (): void => {
            // @ts-expect-error -- an array that is not numbers needs `by`
            getHarmonicMean(["1", "2"]);
            // @ts-expect-error -- an array that is not numbers needs `by`
            getHarmonicMean({ array: [{ n: 1 }] });
        };

        expect(compileOnly).toBeTypeOf("function");
    });
});
