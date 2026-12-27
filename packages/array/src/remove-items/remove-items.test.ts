import { describe, expect, it, vi } from "vitest";
import { removeItems } from "./remove-items.js";

describe("removeItems", () => {
    it("removes every item equal to a value", () => {
        expect(removeItems({ array: [1, 2, 3, 2], values: [2] })).toEqual([
            1, 3,
        ]);
    });

    it("removes the items a predicate matches", () => {
        expect(
            removeItems({
                array: [1, 2, 3, 4],
                predicate: (item) => item % 2 === 0,
            }),
        ).toEqual([1, 3]);
    });

    it("removes an item that either matcher matches", () => {
        expect(
            removeItems({
                array: [1, 2, 3, 4],
                predicate: (item) => item === 1,
                values: [4],
            }),
        ).toEqual([2, 3]);
    });

    it("passes the item, index and array to the predicate", () => {
        const predicate = vi.fn(() => false);
        const array = ["a", "b"];

        removeItems({ array, predicate });

        expect(predicate).toHaveBeenNthCalledWith(1, "a", 0, array);
        expect(predicate).toHaveBeenNthCalledWith(2, "b", 1, array);
    });

    it("matches NaN under SameValueZero", () => {
        expect(
            removeItems({ array: [1, Number.NaN], values: [Number.NaN] }),
        ).toEqual([1]);
    });

    it("uses equals with the array item as left and the value as right", () => {
        const equals = vi.fn(
            ({ left, right }: { left: string; right: string }) =>
                left.toLowerCase() === right,
        );

        expect(
            removeItems({ array: ["A", "b"], values: ["a"], equals }),
        ).toEqual(["b"]);
        expect(equals).toHaveBeenCalledWith({ left: "A", right: "a" });
    });

    it("returns a copy when nothing matches", () => {
        const array = [1, 2];
        const result = removeItems({ array, values: [3] });

        expect(result).toEqual([1, 2]);
        expect(result).not.toBe(array);
    });

    it("returns an empty array for an empty array and keeps every item for empty values", () => {
        expect(removeItems({ array: [], values: [1] })).toEqual([]);
        expect(removeItems({ array: [1], values: [] })).toEqual([1]);
    });

    it("does not mutate the input", () => {
        const array = [1, 2, 3];
        removeItems({ array, values: [2] });

        expect(array).toEqual([1, 2, 3]);
    });
});
