import { describe, expect, it } from "vitest";
import { chunkBy } from "./chunk-by.js";

describe("chunkBy", () => {
    it("starts a new group when the key changes", () => {
        expect(chunkBy({ array: [1, 1, 2, 2, 1], by: (item) => item })).toEqual(
            [[1, 1], [2, 2], [1]],
        );
    });

    it("groups by a property key", () => {
        const array = [{ kind: "a" }, { kind: "a" }, { kind: "b" }];

        expect(chunkBy({ array, by: "kind" })).toEqual([
            [{ kind: "a" }, { kind: "a" }],
            [{ kind: "b" }],
        ]);
    });

    it("treats a missing property as the key undefined", () => {
        expect(
            chunkBy({ array: [{ a: 1 }, {}, {}, { a: 1 }], by: "a" }),
        ).toEqual([[{ a: 1 }], [{}, {}], [{ a: 1 }]]);
    });

    it("matches NaN with NaN and -0 with 0", () => {
        expect(
            chunkBy({
                array: [Number.NaN, Number.NaN, 1, 0, -0],
                by: (item: number) => item,
            }),
        ).toEqual([[Number.NaN, Number.NaN], [1], [0, -0]]);
    });

    it("passes the item, the index and the array to by", () => {
        const array = ["a", "b", "c", "d"];
        const calls: unknown[] = [];

        chunkBy({
            array,
            by: (item, index, source) => {
                calls.push([item, index, source === array]);
                return Math.floor(index / 2);
            },
        });

        expect(calls).toEqual([
            ["a", 0, true],
            ["b", 1, true],
            ["c", 2, true],
            ["d", 3, true],
        ]);
    });

    it("keeps one group when every key is equal", () => {
        expect(chunkBy({ array: [1, 2, 3], by: () => "same" })).toEqual([
            [1, 2, 3],
        ]);
    });

    it("makes one group per item when every key differs from the last", () => {
        expect(chunkBy({ array: [1, 2, 3], by: (item) => item })).toEqual([
            [1],
            [2],
            [3],
        ]);
    });

    it("starts a group for a single item", () => {
        expect(chunkBy({ array: ["x"], by: (item) => item })).toEqual([["x"]]);
    });

    it("returns no groups for an empty array", () => {
        expect(chunkBy({ array: [], by: (item) => item })).toEqual([]);
    });

    it("does not mutate the input and returns new arrays", () => {
        const array = [1, 1, 2];
        const groups = chunkBy({ array, by: (item) => item });

        expect(array).toEqual([1, 1, 2]);
        expect(groups.flat()).toEqual(array);
        expect(groups[0]).not.toBe(array);
    });
});
