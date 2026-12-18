import { describe, expect, it } from "vitest";
import { compactNullish } from "./compact-nullish.js";

describe("compactNullish", () => {
    it("removes null and undefined", () => {
        expect(compactNullish([1, null, 2, undefined, 3])).toEqual([1, 2, 3]);
    });

    it("keeps the other falsy values", () => {
        expect(compactNullish([0, false, "", Number.NaN, 0n])).toEqual([
            0,
            false,
            "",
            Number.NaN,
            0n,
        ]);
    });

    it("returns [] for an empty array and for only nullish items", () => {
        expect(compactNullish([])).toEqual([]);
        expect(compactNullish([null, undefined])).toEqual([]);
    });

    it("does not mutate the input and returns a new array", () => {
        const array = [null, 1];
        const result = compactNullish(array);

        expect(array).toEqual([null, 1]);
        expect(result).not.toBe(array);
    });

    it("narrows the item type", () => {
        const result: number[] = compactNullish<number | null | undefined>([
            1,
            null,
        ]);

        expect(result).toEqual([1]);
    });
});
