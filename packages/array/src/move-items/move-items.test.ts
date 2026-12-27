import { describe, expect, it } from "vitest";
import { moveItems } from "./move-items.js";
import { moveItem } from "../move-item/move-item.js";

const letters = ["a", "b", "c", "d", "e"];

describe("moveItems", () => {
    it("moves the items as one block that starts at to", () => {
        expect(moveItems({ array: letters, indexes: [0, 3], to: 1 })).toEqual([
            "b",
            "a",
            "d",
            "c",
            "e",
        ]);
        expect(moveItems({ array: letters, indexes: [2, 4], to: 0 })).toEqual([
            "c",
            "e",
            "a",
            "b",
            "d",
        ]);
    });

    it("keeps the order of the array, whatever the order of indexes", () => {
        expect(moveItems({ array: letters, indexes: [3, 0], to: 1 })).toEqual(
            moveItems({ array: letters, indexes: [0, 3], to: 1 }),
        );
    });

    it("puts a block that would pass the end at the end", () => {
        expect(moveItems({ array: letters, indexes: [0, 1], to: 4 })).toEqual([
            "c",
            "d",
            "e",
            "a",
            "b",
        ]);
        expect(moveItems({ array: letters, indexes: [0, 1], to: -1 })).toEqual([
            "c",
            "d",
            "e",
            "a",
            "b",
        ]);
    });

    it("gives what moveItem gives for one index", () => {
        for (let from = -6; from <= 5; from += 1) {
            for (let to = -6; to <= 5; to += 1) {
                expect(
                    moveItems({ array: letters, indexes: [from], to }),
                ).toEqual(moveItem({ array: letters, from, to }));
            }
        }
    });

    it("counts a repeated index once and ignores one outside the array", () => {
        expect(
            moveItems({ array: letters, indexes: [1, 1, -4, 9, -9], to: 0 }),
        ).toEqual(["b", "a", "c", "d", "e"]);
    });

    it("returns an unchanged copy when nothing moves or to is outside", () => {
        const unchanged = moveItems({ array: letters, indexes: [], to: 2 });

        expect(unchanged).toEqual(letters);
        expect(unchanged).not.toBe(letters);
        expect(moveItems({ array: letters, indexes: [0], to: 5 })).toEqual(
            letters,
        );
        expect(moveItems({ array: [], indexes: [0], to: 0 })).toEqual([]);
    });

    it("returns the same order when every item moves", () => {
        expect(
            moveItems({ array: letters, indexes: [4, 3, 2, 1, 0], to: 2 }),
        ).toEqual(letters);
    });

    it("throws RangeError for a fractional index", () => {
        expect(() =>
            moveItems({ array: letters, indexes: [0, 1.5], to: 0 }),
        ).toThrow(
            new RangeError(
                "moveItems: indexes must be an integer, received 1.5",
            ),
        );
        expect(() =>
            moveItems({ array: letters, indexes: [0], to: 0.5 }),
        ).toThrow(
            new RangeError("moveItems: to must be an integer, received 0.5"),
        );
    });
});
