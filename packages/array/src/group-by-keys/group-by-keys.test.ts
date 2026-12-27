import { describe, expect, it } from "vitest";
import { groupByKeys } from "./group-by-keys.js";

describe("groupByKeys", () => {
    const array = [
        { team: "a", role: "x", id: 1 },
        { team: "b", role: "x", id: 2 },
        { team: "a", role: "y", id: 3 },
        { team: "a", role: "x", id: 4 },
    ];

    it("nests one level per key", () => {
        expect(groupByKeys({ array, keys: ["team", "role"] })).toEqual({
            a: {
                x: [array[0], array[3]],
                y: [array[2]],
            },
            b: { x: [array[1]] },
        });
    });

    it("groups a single level like groupBy", () => {
        expect(groupByKeys({ array, keys: ["team"] })).toEqual({
            a: [array[0], array[2], array[3]],
            b: [array[1]],
        });
    });

    it("mixes property keys and functions", () => {
        expect(
            groupByKeys({
                array: [1, 2, 3, 4],
                keys: [(n) => (n % 2 === 0 ? "even" : "odd"), (n) => n > 2],
            }),
        ).toEqual({
            odd: { false: [1], true: [3] },
            even: { false: [2], true: [4] },
        });
    });

    it("hands each iteratee the index in the group being split", () => {
        const indexes: number[] = [];

        groupByKeys({
            array: ["a", "b", "a"],
            keys: [(item) => item, (_item, index) => (indexes.push(index), 0)],
        });

        expect(indexes).toEqual([0, 1, 0]);
    });

    it("returns a copy of the array for no keys", () => {
        const items = [1, 2];
        const result = groupByKeys({ array: items, keys: [] });

        expect(result).toEqual([1, 2]);
        expect(result).not.toBe(items);
    });

    it("returns an empty record for an empty array", () => {
        expect(groupByKeys({ array: [], keys: ["a", "b"] })).toEqual({});
    });
});
