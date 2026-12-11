import { describe, expect, it } from "vitest";
import { getSum } from "./get-sum.js";

describe("getSum", () => {
    it("returns 0 for an empty array and undefined for a non-array", () => {
        expect(getSum({ array: [] })).toBe(0);
        expect(getSum({ array: "no" } as never)).toBeUndefined();
        expect(getSum(undefined as never)).toBeUndefined();
    });

    it("adds finite numbers and can read them with by", () => {
        const values = Object.freeze([1, 2, 3]);
        expect(getSum({ array: values })).toBe(6);
        expect(values).toEqual([1, 2, 3]);
        expect(
            getSum({
                array: [{ n: 1 }, { n: 2 }],
                by: "n",
            }),
        ).toBe(3);
    });

    it("throws when an item is not a finite number", () => {
        expect(() => getSum({ array: [1, "2"] })).toThrow(TypeError);
        const values: number[] = [];
        values[0] = 1;
        values[2] = 3;
        expect(() => getSum({ array: values })).toThrow(TypeError);
    });

    it("accepts a bare array", () => {
        expect(getSum([1, 2, 3])).toEqual(6);
        expect(getSum([1, 2, 3])).toEqual(getSum({ array: [1, 2, 3] }));
        expect(getSum([])).toBe(getSum({ array: [] }));
    });
});

describe("getSum option order", () => {
    it("checks by before the array", () => {
        expect(() => getSum({ array: null, by: {} } as never)).toThrow(
            TypeError,
        );
    });
});

describe("getSum overflow", () => {
    it("returns Infinity when a partial sum passes Number.MAX_VALUE", () => {
        expect(
            getSum({
                array: [Number.MAX_VALUE, Number.MAX_VALUE, -Number.MAX_VALUE],
            }),
        ).toBe(Infinity);
        expect(getSum({ array: [-Number.MAX_VALUE, -Number.MAX_VALUE] })).toBe(
            -Infinity,
        );
    });
});
