import { describe, expect, it } from "vitest";
import { splitAt } from "./split-at.js";

describe("splitAt", () => {
    it("splits before the item at index", () => {
        expect(splitAt({ array: [1, 2, 3, 4], index: 1 })).toEqual([
            [1],
            [2, 3, 4],
        ]);
        expect(splitAt({ array: [1, 2, 3, 4], index: 3 })).toEqual([
            [1, 2, 3],
            [4],
        ]);
    });

    it("puts every item on the right for index 0", () => {
        expect(splitAt({ array: [1, 2], index: 0 })).toEqual([[], [1, 2]]);
    });

    it("puts every item on the left for index equal to the length", () => {
        expect(splitAt({ array: [1, 2], index: 2 })).toEqual([[1, 2], []]);
    });

    it("puts every item on the left for an index past the end", () => {
        expect(splitAt({ array: [1, 2], index: 3 })).toEqual([[1, 2], []]);
        expect(splitAt({ array: [1, 2], index: 100 })).toEqual([[1, 2], []]);
    });

    it("counts a negative index from the end", () => {
        expect(splitAt({ array: [1, 2, 3, 4], index: -1 })).toEqual([
            [1, 2, 3],
            [4],
        ]);
        expect(splitAt({ array: [1, 2, 3, 4], index: -4 })).toEqual([
            [],
            [1, 2, 3, 4],
        ]);
    });

    it("puts every item on the right for a negative index past the start", () => {
        expect(splitAt({ array: [1, 2], index: -3 })).toEqual([[], [1, 2]]);
        expect(splitAt({ array: [1, 2], index: -100 })).toEqual([[], [1, 2]]);
    });

    it("truncates a fraction toward zero", () => {
        expect(splitAt({ array: [1, 2, 3], index: 1.9 })).toEqual([
            [1],
            [2, 3],
        ]);
        expect(splitAt({ array: [1, 2, 3], index: -1.9 })).toEqual([
            [1, 2],
            [3],
        ]);
    });

    it("returns two empty arrays for an empty array", () => {
        expect(splitAt({ array: [], index: 0 })).toEqual([[], []]);
        expect(splitAt({ array: [], index: -2 })).toEqual([[], []]);
    });

    it("does not mutate the input and returns new arrays", () => {
        const array = [1, 2, 3];
        const [left, right] = splitAt({ array, index: 3 });

        expect(array).toEqual([1, 2, 3]);
        expect(left).not.toBe(array);
        expect(right).toEqual([]);
    });
});
