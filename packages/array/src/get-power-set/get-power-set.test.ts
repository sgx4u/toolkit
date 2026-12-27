import { describe, expect, it } from "vitest";
import { getPowerSet } from "./get-power-set.js";

describe("getPowerSet", () => {
    it("returns subsets by increasing size, then index order", () => {
        expect(getPowerSet([1, 2, 3])).toEqual([
            [],
            [1],
            [2],
            [3],
            [1, 2],
            [1, 3],
            [2, 3],
            [1, 2, 3],
        ]);
    });

    it("returns only the empty subset for an empty array", () => {
        expect(getPowerSet([])).toEqual([[]]);
    });

    it("keeps duplicate values at different indexes", () => {
        expect(getPowerSet([1, 1])).toEqual([[], [1], [1], [1, 1]]);
    });

    it("does not mutate the input and returns new arrays", () => {
        const array = [1, 2];
        const subsets = getPowerSet(array);

        expect(array).toEqual([1, 2]);
        expect(subsets[3]).not.toBe(array);
    });

    it("builds the largest array within the limit", () => {
        const array = Array.from({ length: 19 }, (_, index) => index);
        const subsets = getPowerSet(array);

        expect(subsets).toHaveLength(524_288);
    });

    it("throws just past the limit, before building anything", () => {
        const array = Array.from({ length: 20 }, (_, index) => index);

        expect(() => getPowerSet(array)).toThrow(RangeError);
        expect(() => getPowerSet(array)).toThrow(
            "getPowerSet: the call would create more than 1000000 items",
        );
    });
});
