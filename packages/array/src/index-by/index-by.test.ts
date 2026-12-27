import { describe, expect, it } from "vitest";
import { indexBy } from "./index-by.js";

const rows = [
    { id: "a", name: "one" },
    { id: "b", name: "two" },
    { id: "a", name: "three" },
];

describe("indexBy", () => {
    it("keeps the last item for a key by default", () => {
        const result = indexBy({ array: rows, by: "id" });

        expect(result).toEqual({ a: rows[2], b: rows[1] });
        expect(Object.keys(result)).toEqual(["a", "b"]);
    });

    it("keeps the last item when onConflict is last", () => {
        expect(indexBy({ array: rows, by: "id", onConflict: "last" })).toEqual({
            a: rows[2],
            b: rows[1],
        });
    });

    it("keeps the first item when onConflict is first", () => {
        expect(indexBy({ array: rows, by: "id", onConflict: "first" })).toEqual(
            { a: rows[0], b: rows[1] },
        );
    });

    it("throws a RangeError for a repeated key when onConflict is throw", () => {
        expect(() =>
            indexBy({ array: rows, by: "id", onConflict: "throw" }),
        ).toThrow(
            new RangeError(
                'indexBy: by must give distinct keys when onConflict is "throw", received "a" twice',
            ),
        );
    });

    it("does not throw for distinct keys when onConflict is throw", () => {
        expect(
            indexBy({
                array: [rows[0], rows[1]],
                by: "id",
                onConflict: "throw",
            }),
        ).toEqual({ a: rows[0], b: rows[1] });
    });

    it("indexes by a function and stringifies the key", () => {
        expect(indexBy({ array: [10, 20], by: (n) => n / 10 })).toEqual({
            1: 10,
            2: 20,
        });
        expect(indexBy({ array: [1, "1"], by: (x) => x })).toEqual({ 1: "1" });
    });

    it("passes the item, index and array to the function", () => {
        const array = ["a"];
        const calls: unknown[] = [];

        indexBy({
            array,
            by: (item, index, source) => {
                calls.push([item, index, source]);
                return item;
            },
        });

        expect(calls).toEqual([["a", 0, array]]);
    });

    it("returns an empty record for an empty array", () => {
        expect(indexBy({ array: [], by: "id" })).toEqual({});
    });

    it("does not mutate the input", () => {
        const copy = structuredClone(rows);

        indexBy({ array: rows, by: "id" });

        expect(rows).toEqual(copy);
    });
});
