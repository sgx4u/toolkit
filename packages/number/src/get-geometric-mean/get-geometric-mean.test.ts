import { describe, expect, it } from "vitest";
import { getGeometricMean } from "./get-geometric-mean.js";

describe("getGeometricMean", () => {
    it("gives the item back for one item or equal items", () => {
        for (const value of [0.1, 10, 100, 0.3, 123.456]) {
            expect(getGeometricMean([value])).toBe(value);
            expect(getGeometricMean([value, value, value])).toBe(value);
        }
    });

    it("reads a long array without spreading it", () => {
        expect(getGeometricMean(Array.from({ length: 200_000 }, () => 2))).toBe(
            2,
        );
    });

    it("returns the geometric mean of a bare array", () => {
        expect(getGeometricMean([1, 2, 4])).toBe(2);
        expect(getGeometricMean([1, 2, 3, 4])).toBeCloseTo(
            2.213363839400643,
            12,
        );
        expect(getGeometricMean([1.5, 2.5, 3.5])).toBeCloseTo(
            2.358846990158267,
            12,
        );
    });

    it("accepts an arguments object", () => {
        expect(getGeometricMean({ array: [1, 2, 4] })).toBe(2);
    });

    it("returns undefined for an empty array", () => {
        expect(getGeometricMean([])).toBeUndefined();
        expect(getGeometricMean({ array: [], by: "n" })).toBeUndefined();
    });

    it("returns the only item of a one-item array", () => {
        expect(getGeometricMean([7])).toBe(7);
    });

    it("returns 0 when any value is 0", () => {
        expect(getGeometricMean([1, 0, 4])).toBe(0);
        expect(getGeometricMean([0])).toBe(0);
        expect(getGeometricMean([0, 0])).toBe(0);
        expect(getGeometricMean([5, 0, -0])).toBe(0);
    });

    it("returns undefined when any value is negative", () => {
        expect(getGeometricMean([-1, 2])).toBeUndefined();
        expect(getGeometricMean([-1, 0, 2])).toBeUndefined();
        expect(getGeometricMean([-4])).toBeUndefined();
    });

    it("stays finite for values near 1e200", () => {
        expect(getGeometricMean([1e200, 1e200])).toBeCloseTo(1e200, -188);
    });

    it("reads each number through a property key", () => {
        expect(getGeometricMean({ array: [{ n: 1 }, { n: 4 }], by: "n" })).toBe(
            2,
        );
    });

    it("reads each number through a function of item, index and array", () => {
        expect(
            getGeometricMean({
                array: ["a", "bb"],
                by: (item) => item.length,
            }),
        ).toBeCloseTo(Math.SQRT2, 12);
    });

    it("does not mutate the input", () => {
        const array = [3, 1, 2];

        getGeometricMean(array);

        expect(array).toEqual([3, 1, 2]);
    });

    it("does not compile for an array that is not numbers without by", () => {
        const compileOnly = (): void => {
            // @ts-expect-error -- an array that is not numbers needs `by`
            getGeometricMean(["1", "2"]);
            // @ts-expect-error -- an array that is not numbers needs `by`
            getGeometricMean({ array: [{ n: 1 }] });
        };

        expect(compileOnly).toBeTypeOf("function");
    });
});
