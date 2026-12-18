import { describe, expect, it } from "vitest";
import { getItemsAt } from "./get-items-at.js";

describe("getItemsAt", () => {
    it("returns the items in the order of the indexes", () => {
        expect(
            getItemsAt({ array: ["a", "b", "c"], indexes: [2, 0, 1] }),
        ).toEqual(["c", "a", "b"]);
    });

    it("keeps duplicate indexes", () => {
        expect(getItemsAt({ array: ["a", "b"], indexes: [1, 1, 0] })).toEqual([
            "b",
            "b",
            "a",
        ]);
    });

    it("counts a negative index from the end", () => {
        expect(
            getItemsAt({ array: ["a", "b", "c"], indexes: [-1, -3] }),
        ).toEqual(["c", "a"]);
    });

    it("reads the first and last positions and skips the ones just past", () => {
        const array = ["a", "b", "c"];

        expect(getItemsAt({ array, indexes: [0, 2] })).toEqual(["a", "c"]);
        expect(getItemsAt({ array, indexes: [3, -4] })).toEqual([]);
    });

    it("skips fractional indexes", () => {
        expect(
            getItemsAt({
                array: ["a", "b"],
                indexes: [0.5, -1.5, 1],
            }),
        ).toEqual(["b"]);
    });

    it("returns [] for an empty array or empty indexes", () => {
        expect(getItemsAt({ array: [], indexes: [0, -1] })).toEqual([]);
        expect(getItemsAt({ array: ["a"], indexes: [] })).toEqual([]);
    });

    it("keeps undefined items", () => {
        expect(getItemsAt({ array: [undefined, 1], indexes: [0] })).toEqual([
            undefined,
        ]);
    });

    it("does not mutate the inputs and returns a new array", () => {
        const array = Object.freeze(["a", "b"]);
        const indexes = Object.freeze([1, 0]);
        const result = getItemsAt({ array, indexes });

        expect(result).not.toBe(array);
        expect(array).toEqual(["a", "b"]);
        expect(indexes).toEqual([1, 0]);
    });
});
