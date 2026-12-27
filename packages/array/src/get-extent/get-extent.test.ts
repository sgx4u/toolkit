import { describe, expect, it } from "vitest";
import { getExtent } from "./get-extent.js";

describe("getExtent", () => {
    it("returns the smallest and the largest number", () => {
        expect(getExtent([3, 1, 2])).toEqual({ min: 1, max: 3 });
        expect(getExtent([-1, -5, 0])).toEqual({ min: -5, max: 0 });
    });

    it("accepts the arguments object", () => {
        expect(getExtent({ array: [3, 1, 2] })).toEqual({ min: 1, max: 3 });
    });

    it("returns undefined for an empty array", () => {
        expect(getExtent([])).toBeUndefined();
        expect(getExtent({ array: [], by: "n" })).toBeUndefined();
    });

    it("returns the same item as min and max for one item", () => {
        expect(getExtent([7])).toEqual({ min: 7, max: 7 });
    });

    it("compares strings, bigints and dates by value", () => {
        expect(getExtent(["b", "a", "c"])).toEqual({ min: "a", max: "c" });
        expect(getExtent([2n, 3n, 1n])).toEqual({ min: 1n, max: 3n });
        const early = new Date(1000);
        const late = new Date(3000);
        const result = getExtent([new Date(2000), early, late]);

        expect(result?.min).toBe(early);
        expect(result?.max).toBe(late);
    });

    it("compares by a property key and returns the items", () => {
        const low = { n: 1 };
        const high = { n: 3 };
        const result = getExtent({ array: [{ n: 2 }, high, low], by: "n" });

        expect(result?.min).toBe(low);
        expect(result?.max).toBe(high);
    });

    it("compares by a function that receives the index and the array", () => {
        const array = [5, 4, 3];
        const calls: number[] = [];
        const result = getExtent({
            array,
            by: (item, index, source) => {
                expect(source).toBe(array);
                calls.push(index);
                return -item;
            },
        });

        expect(result).toEqual({ min: 5, max: 3 });
        expect(calls).toEqual([0, 1, 2]);
    });

    it("returns the first of equal smallest and equal largest items", () => {
        const firstLow = { n: 1, id: "a" };
        const secondLow = { n: 1, id: "b" };
        const firstHigh = { n: 3, id: "c" };
        const secondHigh = { n: 3, id: "d" };
        const result = getExtent({
            array: [firstLow, firstHigh, secondLow, secondHigh],
            by: "n",
        });

        expect(result?.min).toBe(firstLow);
        expect(result?.max).toBe(firstHigh);
    });

    it("compares the dates, strings and bigints a function reads", () => {
        const array = [
            { at: new Date(20), name: "b", size: 2n },
            { at: new Date(10), name: "a", size: 1n },
        ];

        expect(getExtent({ array, by: (item) => item.at })).toEqual({
            min: array[1],
            max: array[0],
        });
        expect(getExtent({ array, by: (item) => item.name })).toEqual({
            min: array[1],
            max: array[0],
        });
        expect(getExtent({ array, by: (item) => item.size })).toEqual({
            min: array[1],
            max: array[0],
        });
    });

    it("does not mutate the input", () => {
        const array = [3, 1, 2];
        getExtent(array);

        expect(array).toEqual([3, 1, 2]);
    });

    it("skips an item with no value", () => {
        const array: { n?: number }[] = [{}, { n: 3 }, {}, { n: 1 }];

        expect(getExtent({ array, by: "n" })).toEqual({
            min: { n: 1 },
            max: { n: 3 },
        });
        expect(getExtent({ array: [{}, {}], by: "n" })).toBeUndefined();
    });
});
