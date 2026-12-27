import { describe, expect, it } from "vitest";
import { removeAtIndexes } from "./remove-at-indexes.js";

describe("removeAtIndexes", () => {
    it("removes the listed indexes", () => {
        expect(
            removeAtIndexes({ array: [1, 2, 3, 4], indexes: [0, 2] }),
        ).toEqual([2, 4]);
    });

    it("counts negative indexes from the end", () => {
        expect(
            removeAtIndexes({ array: [1, 2, 3, 4], indexes: [-1, 0] }),
        ).toEqual([2, 3]);
    });

    it("ignores the order of the indexes", () => {
        expect(
            removeAtIndexes({ array: [1, 2, 3, 4], indexes: [3, 1] }),
        ).toEqual([1, 3]);
    });

    it("removes a repeated index once, also as positive and negative", () => {
        expect(
            removeAtIndexes({ array: [1, 2, 3], indexes: [0, 0, -3] }),
        ).toEqual([2, 3]);
    });

    it("skips indexes outside the array", () => {
        expect(
            removeAtIndexes({ array: [1, 2, 3], indexes: [3, -4, 1] }),
        ).toEqual([1, 3]);
    });

    it("returns a copy for no indexes", () => {
        const array = [1, 2];
        const result = removeAtIndexes({ array, indexes: [] });

        expect(result).toEqual([1, 2]);
        expect(result).not.toBe(array);
    });

    it("returns an empty array for an empty array", () => {
        expect(removeAtIndexes({ array: [], indexes: [0, -1] })).toEqual([]);
    });

    it("does not mutate the input", () => {
        const array = [1, 2, 3];
        const indexes = [0];
        removeAtIndexes({ array, indexes });

        expect(array).toEqual([1, 2, 3]);
        expect(indexes).toEqual([0]);
    });

    it.each([1.5, Number.NaN, Number.POSITIVE_INFINITY])(
        "throws RangeError for index %s",
        (index) => {
            expect(() =>
                removeAtIndexes({ array: [1, 2], indexes: [0, index] }),
            ).toThrow(
                new RangeError(
                    `removeAtIndexes: indexes must be an integer, received ${index}`,
                ),
            );
        },
    );
});
