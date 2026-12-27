import { describe, expect, it } from "vitest";
import { moveItem } from "./move-item.js";

describe("moveItem", () => {
    it("moves an item forward so it has the index to", () => {
        expect(moveItem({ array: [1, 2, 3, 4], from: 0, to: 3 })).toEqual([
            2, 3, 4, 1,
        ]);
        expect(moveItem({ array: [1, 2, 3, 4], from: 0, to: 2 })).toEqual([
            2, 3, 1, 4,
        ]);
    });

    it("moves an item backward", () => {
        expect(moveItem({ array: [1, 2, 3, 4], from: 3, to: 0 })).toEqual([
            4, 1, 2, 3,
        ]);
        expect(moveItem({ array: [1, 2, 3, 4], from: 2, to: 1 })).toEqual([
            1, 3, 2, 4,
        ]);
    });

    it("counts negative indexes from the end", () => {
        expect(moveItem({ array: [1, 2, 3], from: -1, to: 0 })).toEqual([
            3, 1, 2,
        ]);
        expect(moveItem({ array: [1, 2, 3], from: 0, to: -1 })).toEqual([
            2, 3, 1,
        ]);
    });

    it("returns an equal copy when from equals to", () => {
        const array = [1, 2, 3];
        const result = moveItem({ array, from: 1, to: 1 });

        expect(result).toEqual([1, 2, 3]);
        expect(result).not.toBe(array);
    });

    it.each([
        [3, 0],
        [0, 3],
        [-4, 0],
        [0, -4],
    ])("returns an unchanged copy for from %s and to %s", (from, to) => {
        expect(moveItem({ array: [1, 2, 3], from, to })).toEqual([1, 2, 3]);
    });

    it("returns an empty array for an empty array", () => {
        expect(moveItem({ array: [], from: 0, to: 0 })).toEqual([]);
    });

    it("does not mutate the input", () => {
        const array = [1, 2, 3];
        moveItem({ array, from: 0, to: 2 });

        expect(array).toEqual([1, 2, 3]);
    });

    it.each([1.5, Number.NaN, Number.POSITIVE_INFINITY])(
        "throws RangeError for from %s",
        (from) => {
            expect(() => moveItem({ array: [1, 2], from, to: 0 })).toThrow(
                new RangeError(
                    `moveItem: from must be an integer, received ${from}`,
                ),
            );
        },
    );

    it("throws RangeError for a fractional to", () => {
        expect(() => moveItem({ array: [1, 2], from: 0, to: 0.5 })).toThrow(
            new RangeError("moveItem: to must be an integer, received 0.5"),
        );
    });
});
