import { describe, expect, it } from "vitest";
import { findIndexes } from "./find-indexes.js";

describe("findIndexes", () => {
    it("returns every matching index in ascending order", () => {
        expect(
            findIndexes({
                array: [1, 2, 1, 3, 1],
                predicate: (item) => item === 1,
            }),
        ).toEqual([0, 2, 4]);
    });

    it("includes the first and last index", () => {
        expect(
            findIndexes({
                array: ["a", "b", "a"],
                predicate: (item) => item === "a",
            }),
        ).toEqual([0, 2]);
    });

    it("returns [] when nothing matches or the array is empty", () => {
        expect(findIndexes({ array: [1, 2], predicate: () => false })).toEqual(
            [],
        );
        expect(findIndexes({ array: [], predicate: () => true })).toEqual([]);
    });

    it("returns every index when all match", () => {
        expect(
            findIndexes({ array: ["x", "y"], predicate: () => true }),
        ).toEqual([0, 1]);
    });

    it("calls the predicate with the item, index and array", () => {
        const array = ["a", "b"];
        const calls: unknown[] = [];

        findIndexes({
            array,
            predicate: (item, index, source) => {
                calls.push([item, index, source]);
                return false;
            },
        });

        expect(calls).toEqual([
            ["a", 0, array],
            ["b", 1, array],
        ]);
        expect(calls[0]).toEqual(["a", 0, array]);
    });

    it("finds undefined items", () => {
        expect(
            findIndexes({
                array: [undefined, 1],
                predicate: (item) => item === undefined,
            }),
        ).toEqual([0]);
    });

    it("does not mutate the input", () => {
        const array = Object.freeze([1, 2]);

        findIndexes({ array, predicate: () => true });

        expect(array).toEqual([1, 2]);
    });
});
