import { describe, expect, it, vi } from "vitest";
import { partitionBy } from "./partition-by.js";

describe("partitionBy", () => {
    it("places each item in its first matching bucket, then the remainder", () => {
        expect(
            partitionBy({
                array: [1, 5, 10, 20, 2],
                predicates: [(item) => item < 3, (item) => item < 15],
            }),
        ).toEqual([[1, 2], [5, 10], [20]]);
    });

    it("uses the first matching predicate when several match", () => {
        expect(
            partitionBy({
                array: [1, 2],
                predicates: [() => true, () => true],
            }),
        ).toEqual([[1, 2], [], []]);
    });

    it("stops trying predicates after the first match", () => {
        const second = vi.fn(() => true);

        partitionBy({ array: [1, 2], predicates: [() => true, second] });

        expect(second).not.toHaveBeenCalled();
    });

    it("passes the item, the index and the array to each predicate", () => {
        const array = ["a", "b"];
        const calls: unknown[] = [];

        partitionBy({
            array,
            predicates: [
                (item, index, source) => {
                    calls.push([item, index, source === array]);
                    return false;
                },
            ],
        });

        expect(calls).toEqual([
            ["a", 0, true],
            ["b", 1, true],
        ]);
    });

    it("puts every item in the remainder when none match", () => {
        expect(
            partitionBy({ array: [1, 2], predicates: [() => false] }),
        ).toEqual([[], [1, 2]]);
    });

    it("returns one array of every item for no predicates", () => {
        expect(partitionBy({ array: [1, 2], predicates: [] })).toEqual([
            [1, 2],
        ]);
    });

    it("returns empty buckets and an empty remainder for an empty array", () => {
        expect(
            partitionBy({ array: [], predicates: [() => true, () => true] }),
        ).toEqual([[], [], []]);
        expect(partitionBy({ array: [], predicates: [] })).toEqual([[]]);
    });

    it("counts a truthy result", () => {
        expect(
            partitionBy({
                array: [0, 1, 2],
                predicates: [(item: number) => item as never],
            }),
        ).toEqual([[1, 2], [0]]);
    });

    it("does not mutate the input and returns new arrays", () => {
        const array = [1, 2];
        const predicates = [() => true];
        const [first] = partitionBy({ array, predicates });

        expect(array).toEqual([1, 2]);
        expect(predicates).toHaveLength(1);
        expect(first).not.toBe(array);
    });
});
