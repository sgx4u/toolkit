import { describe, expect, it } from "vitest";
import { swapItems } from "./swap-items.js";

describe("swapItems", () => {
    it("swaps two items", () => {
        expect(
            swapItems({ array: [1, 2, 3], firstIndex: 0, secondIndex: 2 }),
        ).toEqual([3, 2, 1]);
        expect(
            swapItems({ array: [1, 2, 3], firstIndex: 2, secondIndex: 0 }),
        ).toEqual([3, 2, 1]);
    });

    it("counts negative indexes from the end", () => {
        expect(
            swapItems({ array: [1, 2, 3], firstIndex: -1, secondIndex: 0 }),
        ).toEqual([3, 2, 1]);
        expect(
            swapItems({ array: [1, 2, 3], firstIndex: -2, secondIndex: -1 }),
        ).toEqual([1, 3, 2]);
    });

    it("returns an equal copy for the same index", () => {
        const array = [1, 2, 3];
        const result = swapItems({ array, firstIndex: 1, secondIndex: 1 });

        expect(result).toEqual([1, 2, 3]);
        expect(result).not.toBe(array);
    });

    it("swapping twice restores the order", () => {
        const once = swapItems({
            array: [1, 2, 3],
            firstIndex: 0,
            secondIndex: 1,
        });

        expect(
            swapItems({ array: once, firstIndex: 0, secondIndex: 1 }),
        ).toEqual([1, 2, 3]);
    });

    it.each([
        [3, 0],
        [0, 3],
        [-4, 0],
        [0, -4],
    ])(
        "returns an unchanged copy for firstIndex %s and secondIndex %s",
        (firstIndex, secondIndex) => {
            expect(
                swapItems({ array: [1, 2, 3], firstIndex, secondIndex }),
            ).toEqual([1, 2, 3]);
        },
    );

    it("returns an empty array for an empty array", () => {
        expect(swapItems({ array: [], firstIndex: 0, secondIndex: 0 })).toEqual(
            [],
        );
    });

    it("does not mutate the input", () => {
        const array = [1, 2, 3];
        swapItems({ array, firstIndex: 0, secondIndex: 2 });

        expect(array).toEqual([1, 2, 3]);
    });

    it.each([1.5])("throws RangeError for firstIndex %s", (firstIndex) => {
        expect(() =>
            swapItems({ array: [1, 2], firstIndex, secondIndex: 0 }),
        ).toThrow(
            new RangeError(
                `swapItems: firstIndex must be an integer, received ${firstIndex}`,
            ),
        );
    });

    it("throws RangeError for a fractional secondIndex", () => {
        expect(() =>
            swapItems({ array: [1, 2], firstIndex: 0, secondIndex: 0.5 }),
        ).toThrow(
            new RangeError(
                "swapItems: secondIndex must be an integer, received 0.5",
            ),
        );
    });
});
