import { describe, expect, it } from "vitest";
import { partition } from "./partition.js";

describe("partition", () => {
    it("splits into matches and the rest, keeping order", () => {
        expect(
            partition({
                array: [1, 2, 3, 4, 5],
                predicate: (item) => item % 2 === 0,
            }),
        ).toEqual([
            [2, 4],
            [1, 3, 5],
        ]);
    });

    it("passes the item, the index and the array to the predicate", () => {
        const array = ["a", "b"];
        const calls: unknown[] = [];

        partition({
            array,
            predicate: (item, index, source) => {
                calls.push([item, index, source === array]);
                return true;
            },
        });

        expect(calls).toEqual([
            ["a", 0, true],
            ["b", 1, true],
        ]);
    });

    it("puts every item first when all match", () => {
        expect(partition({ array: [1, 2], predicate: () => true })).toEqual([
            [1, 2],
            [],
        ]);
    });

    it("puts every item second when none match", () => {
        expect(partition({ array: [1, 2], predicate: () => false })).toEqual([
            [],
            [1, 2],
        ]);
    });

    it("returns two empty arrays for an empty array", () => {
        expect(partition({ array: [], predicate: () => true })).toEqual([
            [],
            [],
        ]);
    });

    it("counts a truthy result", () => {
        expect(
            partition({
                array: [0, 1, 2, 0],
                predicate: (item: number) => item as never,
            }),
        ).toEqual([
            [1, 2],
            [0, 0],
        ]);
    });

    it("does not mutate the input and returns new arrays", () => {
        const array = [1, 2, 3];
        const [matches, rest] = partition({ array, predicate: () => true });

        expect(array).toEqual([1, 2, 3]);
        expect(matches).not.toBe(array);
        expect(rest).toEqual([]);
    });
});
