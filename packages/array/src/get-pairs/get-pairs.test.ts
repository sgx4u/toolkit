import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { getPairs } from "./get-pairs.js";

describe("getPairs", () => {
    it("returns the pairs of three items", () => {
        const values = Object.freeze([1, 2, 3]);
        const pairs = getPairs(values);
        expect(pairs).toEqual([
            [1, 2],
            [1, 3],
            [2, 3],
        ]);
        expect(pairs?.[0]).not.toBe(values);
        expect(values).toEqual([1, 2, 3]);
    });

    it("returns an empty array when fewer than two items are present", () => {
        expect(getPairs([])).toEqual([]);
        expect(getPairs([1])).toEqual([]);
    });

    it("returns undefined when the input is not an array", () => {
        expect(getPairs(null as never)).toBeUndefined();
    });

    it("returns undefined for a non-array object or typed array", () => {
        expect(getPairs({} as never)).toBeUndefined();
        expect(getPairs(new Uint8Array([1]) as never)).toBeUndefined();
        expect(getPairs("text" as never)).toBeUndefined();
    });

    it("returns one pair for every two indexes", () => {
        fc.assert(
            fc.property(fc.array(fc.integer(), { maxLength: 8 }), (values) => {
                const pairs = getPairs(values);
                const count = (values.length * (values.length - 1)) / 2;
                expect(pairs).toHaveLength(count);
                if (values.length >= 2) {
                    expect(pairs?.[0]).toEqual([values[0], values[1]]);
                    expect(pairs?.at(-1)).toEqual([
                        values[values.length - 2],
                        values[values.length - 1],
                    ]);
                }
            }),
            { numRuns: 25, seed: 1 },
        );
    });

    it("throws before building more than 1,000,000 pairs", () => {
        expect(() => getPairs(new Array<number>(1415))).toThrow(RangeError);
    });
});

describe("getPairs at the D-005 limits", () => {
    it("builds the pairs of 1414 items as 998,991 pairs", () => {
        const array = Array.from({ length: 1414 }, (_, index) => index);
        expect(getPairs(array)).toHaveLength(998_991);
    });
});
