import { describe, expect, it } from "vitest";
import { toggleItem } from "./toggle-item.js";

describe("toggleItem", () => {
    it("removes every equal item", () => {
        expect(toggleItem({ array: [1, 2, 2, 3], item: 2 })).toEqual([1, 3]);
    });

    it("appends a missing item by default", () => {
        expect(toggleItem({ array: [1, 3], item: 2 })).toEqual([1, 3, 2]);
        expect(
            toggleItem({ array: [1, 3], item: 2, placement: "end" }),
        ).toEqual([1, 3, 2]);
    });

    it("prepends a missing item for placement start", () => {
        expect(
            toggleItem({ array: [1, 3], item: 2, placement: "start" }),
        ).toEqual([2, 1, 3]);
    });

    it("ignores placement when the item is present", () => {
        expect(
            toggleItem({ array: [1, 2], item: 2, placement: "start" }),
        ).toEqual([1]);
    });

    it("inserts into an empty array", () => {
        expect(toggleItem({ array: [], item: 1 })).toEqual([1]);
    });

    it("matches NaN under SameValueZero", () => {
        expect(
            toggleItem({ array: [1, Number.NaN], item: Number.NaN }),
        ).toEqual([1]);
    });

    it("uses equals with the array item as left and item as right", () => {
        const equals = ({ left, right }: { left: string; right: string }) =>
            left.toLowerCase() === right;

        expect(toggleItem({ array: ["A", "b"], item: "a", equals })).toEqual([
            "b",
        ]);
        expect(toggleItem({ array: ["A", "b"], item: "c", equals })).toEqual([
            "A",
            "b",
            "c",
        ]);
    });

    it("does not mutate the input and returns a new array", () => {
        const array = [1, 2];
        const result = toggleItem({ array, item: 3 });

        expect(array).toEqual([1, 2]);
        expect(result).not.toBe(array);
    });
});
