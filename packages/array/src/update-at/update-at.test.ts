import { describe, expect, it, vi } from "vitest";
import { updateAt } from "./update-at.js";

describe("updateAt", () => {
    it("replaces the item with a value", () => {
        expect(updateAt({ array: [1, 2, 3], index: 1, updater: 9 })).toEqual([
            1, 9, 3,
        ]);
    });

    it("calls a function with the item and its position", () => {
        const updater = vi.fn((item: number) => item * 10);

        expect(updateAt({ array: [1, 2, 3], index: 2, updater })).toEqual([
            1, 2, 30,
        ]);
        expect(updater).toHaveBeenCalledExactlyOnceWith(3, 2);
    });

    it("counts a negative index from the end and passes the position", () => {
        const updater = vi.fn((item: number) => item + 1);

        expect(updateAt({ array: [1, 2, 3], index: -3, updater })).toEqual([
            2, 2, 3,
        ]);
        expect(updater).toHaveBeenCalledWith(1, 0);
    });

    it.each([3, -4])("returns an unchanged copy for index %s", (index) => {
        const updater = vi.fn((item: number) => item);
        const array = [1, 2, 3];
        const result = updateAt({ array, index, updater });

        expect(result).toEqual([1, 2, 3]);
        expect(result).not.toBe(array);
        expect(updater).not.toHaveBeenCalled();
    });

    it("returns an empty array for an empty array", () => {
        expect(updateAt({ array: [], index: 0, updater: 1 })).toEqual([]);
    });

    it("does not mutate the input", () => {
        const array = [1, 2, 3];
        updateAt({ array, index: 0, updater: 9 });

        expect(array).toEqual([1, 2, 3]);
    });

    it.each([0.5])("throws RangeError for index %s", (index) => {
        expect(() => updateAt({ array: [1], index, updater: 2 })).toThrow(
            new RangeError(
                `updateAt: index must be an integer, received ${index}`,
            ),
        );
    });
});
