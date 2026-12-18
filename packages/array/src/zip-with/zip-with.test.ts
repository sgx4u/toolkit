import { describe, expect, it } from "vitest";
import { zipWith } from "./zip-with.js";

describe("zipWith", () => {
    it("combines the items at each index", () => {
        expect(
            zipWith({
                arrays: [
                    [1, 2],
                    [10, 20],
                ],
                combine: ([first, second]) => (first ?? 0) + (second ?? 0),
            }),
        ).toEqual([11, 22]);
    });

    it("passes the tuple as one array, plus its index", () => {
        const calls: [unknown[], number][] = [];
        zipWith({
            arrays: [
                [1, 2],
                ["a", "b"],
            ],
            combine: (items, index) => calls.push([items, index]),
        });

        expect(calls).toEqual([
            [[1, "a"], 0],
            [[2, "b"], 1],
        ]);
    });

    it("fills missing entries with undefined by default", () => {
        expect(
            zipWith({ arrays: [[1, 2], [3]], combine: (items) => items }),
        ).toEqual([
            [1, 3],
            [2, undefined],
        ]);
    });

    it("fills missing entries with fillValue", () => {
        expect(
            zipWith({
                arrays: [[1, 2], [3]],
                fillValue: 0,
                combine: ([first, second]) => first + second,
            }),
        ).toEqual([4, 2]);
    });

    it("stops at the shortest array in shortest mode", () => {
        expect(
            zipWith({
                arrays: [[1, 2, 3], [4]],
                mode: "shortest",
                combine: (items) => items.length,
            }),
        ).toEqual([2]);
    });

    it("throws RangeError in strict mode when lengths differ", () => {
        expect(() =>
            zipWith({
                arrays: [[1], [2, 3]],
                mode: "strict",
                combine: (items) => items,
            }),
        ).toThrow(
            new RangeError(
                'zipWith: arrays must have the same length when mode is "strict", but array 1 has length 2 and array 0 has length 1',
            ),
        );
    });

    it("returns [] without calling combine for no arrays", () => {
        let calls = 0;
        const result = zipWith({
            arrays: [],
            combine: () => (calls += 1),
        });

        expect(result).toEqual([]);
        expect(calls).toBe(0);
    });

    it("handles a long list of arrays", () => {
        const arrays = Array.from({ length: 200_000 }, () => [1]);

        expect(zipWith({ arrays, combine: (items) => items.length })).toEqual([
            200_000,
        ]);
    });

    it("does not mutate the inputs", () => {
        const first = [1, 2];
        const second = [10];
        zipWith({ arrays: [first, second], combine: (items) => items });

        expect(first).toEqual([1, 2]);
        expect(second).toEqual([10]);
    });
});
