import { describe, expect, it } from "vitest";
import { getMax } from "./get-max.js";

describe("getMax", () => {
    it("returns the largest number", () => {
        expect(getMax([3, 1, 2])).toBe(3);
        expect(getMax([-1, -5, 0])).toBe(0);
    });

    it("accepts the arguments object", () => {
        expect(getMax({ array: [3, 1, 2] })).toBe(3);
    });

    it("returns undefined for an empty array", () => {
        expect(getMax([])).toBeUndefined();
        expect(getMax({ array: [], by: "n" })).toBeUndefined();
    });

    it("returns the only item of a one-item array", () => {
        expect(getMax([7])).toBe(7);
    });

    it("compares strings, bigints and dates by value", () => {
        expect(getMax(["b", "c", "a"])).toBe("c");
        expect(getMax([1n, 3n, 2n])).toBe(3n);
        const late = new Date(3000);
        expect(getMax([new Date(1000), late, new Date(2000)])).toBe(late);
    });

    it("compares by a property key and returns the item", () => {
        const high = { n: 3 };
        expect(getMax({ array: [{ n: 1 }, high, { n: 2 }], by: "n" })).toBe(
            high,
        );
    });

    it("compares by a function that receives the index and the array", () => {
        const array = [3, 4, 5];
        const calls: number[] = [];
        const result = getMax({
            array,
            by: (item, index, source) => {
                expect(source).toBe(array);
                calls.push(index);
                return -item;
            },
        });

        expect(result).toBe(3);
        expect(calls).toEqual([0, 1, 2]);
    });

    it("returns the first of equal largest items", () => {
        const first = { n: 3, id: "first" };
        const second = { n: 3, id: "second" };

        expect(getMax({ array: [{ n: 2 }, first, second], by: "n" })).toBe(
            first,
        );
    });

    it("compares the dates, strings and bigints a function reads", () => {
        const array = [
            { at: new Date(20), name: "b", size: 2n },
            { at: new Date(10), name: "a", size: 1n },
        ];

        expect(getMax({ array, by: (item) => item.at })).toEqual(array[0]);
        expect(getMax({ array, by: (item) => item.name })).toEqual(array[0]);
        expect(getMax({ array, by: (item) => item.size })).toEqual(array[0]);
    });

    it("does not mutate the input", () => {
        const array = [3, 1, 2];
        getMax(array);

        expect(array).toEqual([3, 1, 2]);
    });

    it("skips an item with no value, wherever it is", () => {
        const items: { id: number; n?: number | null }[] = [
            { id: 1, n: 3 },
            { id: 2 },
            { id: 3, n: 1 },
            { id: 4, n: null },
            { id: 5, n: 5 },
        ];
        const expected = items[4];

        for (let shift = 0; shift < items.length; shift += 1) {
            const array = [...items.slice(shift), ...items.slice(0, shift)];

            expect(getMax({ array, by: (item) => item.n })).toBe(expected);
        }
        expect(getMax({ array: [{}, {}], by: "n" })).toBeUndefined();
        expect(getMax([undefined, 2])).toBe(2);
    });
});
