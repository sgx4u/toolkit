import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { getPowerSet } from "./get-power-set.js";
import { getCombinations } from "../get-combinations/get-combinations.js";

describe("getPowerSet", () => {
    it("returns subsets by increasing size", () => {
        const values = Object.freeze([1, 2]);
        const subsets = getPowerSet(values);
        expect(subsets).toEqual([[], [1], [2], [1, 2]]);
        expect(subsets?.[3]).not.toBe(values);
        expect(values).toEqual([1, 2]);
    });

    it("returns one empty subset for an empty array", () => {
        expect(getPowerSet([])).toEqual([[]]);
    });

    it("returns undefined when the input is not an array", () => {
        expect(getPowerSet("no" as never)).toBeUndefined();
        expect(getPowerSet(undefined as never)).toBeUndefined();
    });

    it("treats equal values at different indexes as distinct", () => {
        expect(getPowerSet([1, 1])).toEqual([[], [1], [1], [1, 1]]);
    });

    it("returns undefined for a non-array object or typed array", () => {
        expect(getPowerSet({} as never)).toBeUndefined();
        expect(getPowerSet(new Uint8Array([1]) as never)).toBeUndefined();
        expect(getPowerSet(null as never)).toBeUndefined();
    });

    it("has one subset for every combination of indexes", () => {
        fc.assert(
            fc.property(fc.array(fc.integer(), { maxLength: 6 }), (values) => {
                const subsets = getPowerSet(values);
                expect(subsets).toHaveLength(2 ** values.length);
                expect(subsets?.[0]).toEqual([]);
                expect(subsets?.at(-1)).toEqual(values);
                const bySize = getCombinations({
                    array: values,
                    size: Math.min(2, values.length),
                });
                const matching = subsets?.filter(
                    (subset) => subset.length === Math.min(2, values.length),
                );
                expect(matching).toEqual(bySize);
            }),
            { numRuns: 25, seed: 1 },
        );
    });

    it("throws before building more than 1,000,000 subsets", () => {
        const array = Array.from({ length: 20 }, (_, index) => index);
        expect(() => getPowerSet(array)).toThrow(
            new RangeError(
                'getPowerSet: expected "array" to be small enough to build at most 1000000 subsets, not 1048576, but received an array of length 20.',
            ),
        );
    });
});

describe("getPowerSet at the D-005 limits", () => {
    it("builds the power set of 19 items as 524,288 subsets", () => {
        const array = Array.from({ length: 19 }, (_, index) => index);
        expect(getPowerSet(array)).toHaveLength(524_288);
    });
});
