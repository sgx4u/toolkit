import { describe, expect, it } from "vitest";
import { getMode } from "./get-mode.js";

describe("getMode", () => {
    it("returns the most frequent item", () => {
        expect(getMode(["a", "b", "a"])).toEqual(["a"]);
    });

    it("returns every tied item in first-seen order", () => {
        expect(getMode([3, 1, 3, 2, 1])).toEqual([3, 1]);
    });

    it("returns every item when each appears once", () => {
        expect(getMode(["a", "b", "c"])).toEqual(["a", "b", "c"]);
    });

    it("counts NaN values as equal to each other", () => {
        expect(getMode([NaN, 1, NaN])).toEqual([NaN]);
    });

    it("accepts an arguments object", () => {
        expect(getMode({ array: [1, 1, 2] })).toEqual([1]);
    });

    it("counts by a key and returns the first item of each modal key", () => {
        const array = [
            { k: "x", n: 1 },
            { k: "y", n: 2 },
            { k: "x", n: 3 },
        ];

        expect(getMode({ array, by: "k" })).toEqual([array[0]]);
        expect(getMode({ array, by: (item) => item.n % 2 })).toEqual([
            array[0],
        ]);
    });

    it("returns an empty array for an empty array", () => {
        expect(getMode([])).toEqual([]);
    });

    it("handles a long array of distinct items", () => {
        const array = Array.from({ length: 300_000 }, (_, index) => index);

        expect(getMode(array)).toHaveLength(300_000);
    });

    it("does not mutate the input", () => {
        const array = [1, 2, 1];

        getMode(array);

        expect(array).toEqual([1, 2, 1]);
    });
});
