import { describe, expect, it } from "vitest";
import { getMin } from "./get-min.js";

describe("getMin", () => {
    it("returns the smallest number", () => {
        expect(getMin([3, 1, 2])).toBe(1);
        expect(getMin([-1, -5, 0])).toBe(-5);
    });

    it("accepts the arguments object", () => {
        expect(getMin({ array: [3, 1, 2] })).toBe(1);
    });

    it("returns undefined for an empty array", () => {
        expect(getMin([])).toBeUndefined();
        expect(getMin({ array: [], by: "n" })).toBeUndefined();
    });

    it("returns the only item of a one-item array", () => {
        expect(getMin([7])).toBe(7);
    });

    it("compares strings, bigints and dates by value", () => {
        expect(getMin(["b", "a", "c"])).toBe("a");
        expect(getMin([3n, 1n, 2n])).toBe(1n);
        const early = new Date(1000);
        expect(getMin([new Date(3000), early, new Date(2000)])).toBe(early);
    });

    it("compares by a property key and returns the item", () => {
        const low = { n: 1 };
        expect(getMin({ array: [{ n: 3 }, low, { n: 2 }], by: "n" })).toBe(low);
    });

    it("compares by a function that receives the index and the array", () => {
        const array = [5, 4, 3];
        const calls: number[] = [];
        const result = getMin({
            array,
            by: (item, index, source) => {
                expect(source).toBe(array);
                calls.push(index);
                return -item;
            },
        });

        expect(result).toBe(5);
        expect(calls).toEqual([0, 1, 2]);
    });

    it("returns the first of equal smallest items", () => {
        const first = { n: 1, id: "first" };
        const second = { n: 1, id: "second" };

        expect(getMin({ array: [{ n: 2 }, first, second], by: "n" })).toBe(
            first,
        );
    });

    it("does not mutate the input", () => {
        const array = [3, 1, 2];
        getMin(array);

        expect(array).toEqual([3, 1, 2]);
    });
});
