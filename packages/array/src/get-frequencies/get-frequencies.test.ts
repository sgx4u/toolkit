import { describe, expect, it } from "vitest";
import { getFrequencies } from "./get-frequencies.js";

describe("getFrequencies", () => {
    it("counts each distinct item in first-seen order", () => {
        expect(getFrequencies(["b", "a", "b", "c", "b", "a"])).toEqual([
            { value: "b", item: "b", count: 3 },
            { value: "a", item: "a", count: 2 },
            { value: "c", item: "c", count: 1 },
        ]);
    });

    it("accepts an arguments object", () => {
        expect(getFrequencies({ array: [1, 1] })).toEqual([
            { value: 1, item: 1, count: 2 },
        ]);
    });

    it("counts by a function and keeps the first item of each value", () => {
        const array = [{ n: 1.1 }, { n: 2.5 }, { n: 1.9 }];

        expect(
            getFrequencies({ array, by: (item) => Math.floor(item.n) }),
        ).toEqual([
            { value: 1, item: array[0], count: 2 },
            { value: 2, item: array[1], count: 1 },
        ]);
    });

    it("counts by a property key", () => {
        expect(
            getFrequencies({
                array: [{ kind: "x" }, { kind: "y" }, { kind: "x" }],
                by: "kind",
            }).map(({ value, count }) => [value, count]),
        ).toEqual([
            ["x", 2],
            ["y", 1],
        ]);
    });

    it("passes the item, index and array to the function", () => {
        const array = ["a", "b"];
        const calls: unknown[] = [];

        getFrequencies({
            array,
            by: (item, index, source) => {
                calls.push([item, index, source]);
                return item;
            },
        });

        expect(calls).toEqual([
            ["a", 0, array],
            ["b", 1, array],
        ]);
    });

    it("compares with SameValueZero", () => {
        expect(getFrequencies([Number.NaN, Number.NaN, 0, -0])).toEqual([
            { value: Number.NaN, item: Number.NaN, count: 2 },
            { value: 0, item: 0, count: 2 },
        ]);
        expect(getFrequencies([1, "1"])).toHaveLength(2);
    });

    it("counts equal-looking objects separately, by reference", () => {
        const first = { id: 1 };
        const second = { id: 1 };

        expect(getFrequencies([first, second, first])).toEqual([
            { value: first, item: first, count: 2 },
            { value: second, item: second, count: 1 },
        ]);
    });

    it("returns an empty array for an empty array", () => {
        expect(getFrequencies([])).toEqual([]);
        expect(getFrequencies({ array: [], by: "x" })).toEqual([]);
    });

    it("does not mutate the input", () => {
        const array = [1, 2, 1];

        getFrequencies(array);

        expect(array).toEqual([1, 2, 1]);
    });
});
