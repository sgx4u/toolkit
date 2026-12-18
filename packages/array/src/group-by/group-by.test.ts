import { describe, expect, it } from "vitest";
import { groupBy } from "./group-by.js";

describe("groupBy", () => {
    it("groups by a function into a record in first-seen order", () => {
        expect(groupBy({ array: [6.1, 4.2, 6.3], by: Math.floor })).toEqual({
            4: [4.2],
            6: [6.1, 6.3],
        });
        expect(
            Object.keys(groupBy({ array: ["b", "a", "b"], by: (x) => x })),
        ).toEqual(["b", "a"]);
    });

    it("groups by a property key", () => {
        const array = [
            { kind: "x", id: 1 },
            { kind: "y", id: 2 },
            { kind: "x", id: 3 },
        ];

        expect(groupBy({ array, by: "kind" })).toEqual({
            x: [array[0], array[2]],
            y: [array[1]],
        });
    });

    it("passes the item, index and array to the function", () => {
        const array = ["a", "b"];
        const calls: unknown[] = [];

        groupBy({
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

    it("returns an empty record or map for an empty array", () => {
        expect(groupBy({ array: [], by: (x) => x })).toEqual({});
        expect(groupBy({ array: [], by: (x) => x, asMap: true }).size).toBe(0);
    });

    it("stringifies keys in a record", () => {
        const first = {};
        const second = {};

        expect(groupBy({ array: [first, second], by: (x) => x })).toEqual({
            "[object Object]": [first, second],
        });
        expect(groupBy({ array: [1, "1"], by: (x) => x })).toEqual({
            1: [1, "1"],
        });
    });

    it("keeps original keys in a map", () => {
        const first = {};
        const second = {};
        const map = groupBy({
            array: [first, second, 1, "1", Number.NaN, Number.NaN],
            by: (x) => x,
            asMap: true,
        });

        expect([...map.keys()]).toEqual([first, second, 1, "1", Number.NaN]);
        expect(map.get(Number.NaN)).toEqual([Number.NaN, Number.NaN]);
    });

    it("treats asMap false like the default", () => {
        expect(groupBy({ array: [1], by: (x) => x, asMap: false })).toEqual({
            1: [1],
        });
    });

    it("does not mutate the input", () => {
        const array = [1, 2, 3];
        const result = groupBy({ array, by: (x) => x % 2 });

        expect(array).toEqual([1, 2, 3]);
        expect(result[1]).not.toBe(array);
    });
});
