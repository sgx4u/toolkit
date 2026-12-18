import { describe, expect, it } from "vitest";
import { getUniqueItemsBy } from "./get-unique-items-by.js";

const rows = [
    { id: 1, name: "a" },
    { id: 2, name: "b" },
    { id: 1, name: "c" },
];

describe("getUniqueItemsBy", () => {
    it("keeps the first item of each key by default", () => {
        expect(getUniqueItemsBy({ array: rows, by: "id" })).toEqual([
            rows[0],
            rows[1],
        ]);
    });

    it("keeps the first item when keep is first", () => {
        expect(
            getUniqueItemsBy({ array: rows, by: "id", keep: "first" }),
        ).toEqual([rows[0], rows[1]]);
    });

    it("keeps the last item, at its own position, when keep is last", () => {
        expect(
            getUniqueItemsBy({ array: rows, by: "id", keep: "last" }),
        ).toEqual([rows[1], rows[2]]);
    });

    it("works with a function and passes item, index and array", () => {
        const calls: unknown[] = [];
        const array = [10, 11, 20];

        const result = getUniqueItemsBy({
            array,
            by: (item, index, source) => {
                calls.push([item, index, source]);
                return Math.floor(item / 10);
            },
        });

        expect(result).toEqual([10, 20]);
        expect(calls).toEqual([
            [10, 0, array],
            [11, 1, array],
            [20, 2, array],
        ]);
    });

    it("compares keys with SameValueZero", () => {
        expect(
            getUniqueItemsBy({
                array: [1, 1, 0, "0"],
                by: (item) => item,
            }),
        ).toEqual([1, 0, "0"]);
    });

    it("returns an empty array for an empty array", () => {
        expect(getUniqueItemsBy({ array: [], by: "id" })).toEqual([]);
        expect(getUniqueItemsBy({ array: [], by: "id", keep: "last" })).toEqual(
            [],
        );
    });

    it("does not mutate the input", () => {
        const copy = structuredClone(rows);

        getUniqueItemsBy({ array: rows, by: "id", keep: "last" });

        expect(rows).toEqual(copy);
    });
});
