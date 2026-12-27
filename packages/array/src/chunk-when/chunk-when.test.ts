import { describe, expect, it } from "vitest";
import { chunkWhen } from "./chunk-when.js";

describe("chunkWhen", () => {
    it("starts a new group where the gap between neighbours is large", () => {
        expect(
            chunkWhen({
                array: [1, 2, 10, 11, 30],
                shouldSplit: ({ previous, current }) => current - previous > 5,
            }),
        ).toEqual([[1, 2], [10, 11], [30]]);
    });

    it("compares each item with its neighbour, not with the group's first item", () => {
        expect(
            chunkWhen({
                array: [0, 4, 8, 12],
                shouldSplit: ({ previous, current }) => current - previous > 5,
            }),
        ).toEqual([[0, 4, 8, 12]]);
    });

    it("calls shouldSplit once for each pair, from left to right", () => {
        const pairs: unknown[] = [];
        chunkWhen({
            array: ["a", "b", "c"],
            shouldSplit: (pair) => {
                pairs.push(pair);
            },
        });

        expect(pairs).toEqual([
            { previous: "a", current: "b" },
            { previous: "b", current: "c" },
        ]);
    });

    it("counts a truthy result", () => {
        expect(chunkWhen({ array: [1, 2], shouldSplit: () => "yes" })).toEqual([
            [1],
            [2],
        ]);
    });

    it("does not call shouldSplit for one item or for none", () => {
        const shouldSplit = (): never => {
            throw new Error("called");
        };

        expect(chunkWhen({ array: ["x"], shouldSplit })).toEqual([["x"]]);
        expect(chunkWhen({ array: [], shouldSplit })).toEqual([]);
    });

    it("keeps undefined items", () => {
        expect(
            chunkWhen({
                array: [undefined, undefined, 1],
                shouldSplit: ({ previous, current }) => previous !== current,
            }),
        ).toEqual([[undefined, undefined], [1]]);
    });

    it("does not mutate the input", () => {
        const array = [1, 2, 3];
        const groups = chunkWhen({ array, shouldSplit: () => false });

        expect(array).toEqual([1, 2, 3]);
        expect(groups[0]).not.toBe(array);
    });
});
