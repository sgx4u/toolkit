import { describe, expect, it } from "vitest";
import { getQuartiles } from "./get-quartiles.js";

describe("getQuartiles", () => {
    it("returns the three points and the middle width", () => {
        expect(getQuartiles(Object.freeze([5, 1, 4, 2, 3]))).toEqual({
            lower: 2,
            median: 3,
            upper: 4,
            interquartileRange: 2,
        });
        expect(getQuartiles([1, 2, 3, 4])).toEqual({
            lower: 1.75,
            median: 2.5,
            upper: 3.25,
            interquartileRange: 1.5,
        });
    });

    it("reads each number through by", () => {
        expect(getQuartiles({ array: [{ n: 9 }], by: "n" })).toEqual({
            lower: 9,
            median: 9,
            upper: 9,
            interquartileRange: 0,
        });
    });

    it("has no quartiles for an empty array", () => {
        expect(getQuartiles([])).toBeUndefined();
    });
});
