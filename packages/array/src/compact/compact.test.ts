import { describe, expect, it } from "vitest";
import { compact } from "./compact.js";

describe("compact", () => {
    it("removes every falsy value", () => {
        expect(
            compact([0, 1, false, "", "a", null, undefined, Number.NaN, 0n]),
        ).toEqual([1, "a"]);
    });

    it("removes negative zero", () => {
        expect(compact([-0, 2])).toEqual([2]);
    });

    it("keeps truthy values, including whitespace, 1n, objects and arrays", () => {
        const object = {};
        const list: number[] = [];

        const result = compact([true, " ", 1n, -1, object, list]);

        expect(result).toEqual([true, " ", 1n, -1, object, list]);
        expect(result[4]).toBe(object);
    });

    it("keeps the order of the remaining items", () => {
        expect(compact([3, 0, 1, null, 2])).toEqual([3, 1, 2]);
    });

    it("returns [] for an empty array and for only falsy items", () => {
        expect(compact([])).toEqual([]);
        expect(compact([0, "", null])).toEqual([]);
    });

    it("does not mutate the input and returns a new array", () => {
        const array = [0, 1];
        const result = compact(array);

        expect(array).toEqual([0, 1]);
        expect(result).not.toBe(array);
    });

    it("narrows the item type", () => {
        const result: string[] = compact<string | null | undefined | "">([
            "a",
            null,
        ]);

        expect(result).toEqual(["a"]);
    });
});
