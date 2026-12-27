import { describe, expect, it } from "vitest";
import { orderByKeys } from "./order-by-keys.js";

const rows = [
    { id: 2, name: "Bo" },
    { id: 1, name: "Ann" },
    { id: 2, name: "Bea" },
];

describe("orderByKeys", () => {
    it("returns one item per key in the order of keys", () => {
        expect(
            orderByKeys({ array: rows, keys: [1, 2, 3], key: "id" }),
        ).toEqual([rows[1], rows[2], undefined]);
    });

    it("keeps the last item when two items share a key", () => {
        expect(orderByKeys({ array: rows, keys: [2], key: "id" })).toEqual([
            rows[2],
        ]);
    });

    it('compares keys as a Map does, so 1 and "1" stay distinct', () => {
        expect(
            orderByKeys({
                array: [1, "1"],
                keys: [1, "1", 2],
                key: (item) => item,
            }),
        ).toEqual([1, "1", undefined]);
    });

    it("repeats an item when keys repeats", () => {
        expect(orderByKeys({ array: rows, keys: [1, 1], key: "id" })).toEqual([
            rows[1],
            rows[1],
        ]);
    });

    it("returns an empty array for empty keys", () => {
        expect(orderByKeys({ array: rows, keys: [], key: "id" })).toEqual([]);
        expect(orderByKeys({ array: [], keys: [1], key: "id" })).toEqual([
            undefined,
        ]);
    });

    it("reads a key through a function of item, index and array", () => {
        expect(
            orderByKeys({
                array: ["a", "bb"],
                keys: [1, -1],
                key: (item, index, array) => item.length + index - array.length,
            }),
        ).toEqual(["bb", "a"]);
    });

    it("does not mutate the inputs", () => {
        const array = [...rows];
        const keys = [1, 2];

        orderByKeys({ array, keys, key: "id" });

        expect(array).toEqual(rows);
        expect(keys).toEqual([1, 2]);
    });
});
