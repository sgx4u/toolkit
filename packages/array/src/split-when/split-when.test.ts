import { describe, expect, it, vi } from "vitest";
import { splitWhen } from "./split-when.js";

describe("splitWhen", () => {
    it("starts the right side at the first match", () => {
        expect(
            splitWhen({ array: [1, 2, 3, 4], predicate: (item) => item > 2 }),
        ).toEqual([
            [1, 2],
            [3, 4],
        ]);
    });

    it("splits only at the first match", () => {
        expect(
            splitWhen({ array: [1, 5, 2, 5], predicate: (item) => item > 2 }),
        ).toEqual([[1], [5, 2, 5]]);
    });

    it("does not call the predicate after the first match", () => {
        const predicate = vi.fn((item: number) => item > 2);

        splitWhen({ array: [1, 3, 4], predicate });

        expect(predicate).toHaveBeenCalledTimes(2);
    });

    it("passes the item, the index and the array to the predicate", () => {
        const array = ["a", "b"];
        const calls: unknown[] = [];

        splitWhen({
            array,
            predicate: (item, index, source) => {
                calls.push([item, index, source === array]);
                return false;
            },
        });

        expect(calls).toEqual([
            ["a", 0, true],
            ["b", 1, true],
        ]);
    });

    it("puts every item on the right when the first item matches", () => {
        expect(splitWhen({ array: [1, 2], predicate: () => true })).toEqual([
            [],
            [1, 2],
        ]);
    });

    it("puts every item on the left when nothing matches", () => {
        expect(splitWhen({ array: [1, 2], predicate: () => false })).toEqual([
            [1, 2],
            [],
        ]);
    });

    it("returns two empty arrays for an empty array", () => {
        expect(splitWhen({ array: [], predicate: () => true })).toEqual([
            [],
            [],
        ]);
    });

    it("counts a truthy result", () => {
        expect(
            splitWhen({
                array: [0, 0, 7, 8],
                predicate: (item: number) => item as never,
            }),
        ).toEqual([
            [0, 0],
            [7, 8],
        ]);
    });

    it("does not mutate the input and returns new arrays", () => {
        const array = [1, 2, 3];
        const [left] = splitWhen({ array, predicate: () => false });

        expect(array).toEqual([1, 2, 3]);
        expect(left).not.toBe(array);
    });
});
