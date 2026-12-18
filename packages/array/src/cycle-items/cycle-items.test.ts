import { describe, expect, it } from "vitest";
import { cycleItems } from "./cycle-items.js";

describe("cycleItems", () => {
    it("wraps to the start after the last item", () => {
        expect(cycleItems({ array: [1, 2, 3], count: 5 })).toEqual([
            1, 2, 3, 1, 2,
        ]);
    });

    it("takes a prefix when count is below the length", () => {
        expect(cycleItems({ array: [1, 2, 3], count: 2 })).toEqual([1, 2]);
    });

    it("takes every item once when count equals the length", () => {
        expect(cycleItems({ array: [1, 2, 3], count: 3 })).toEqual([1, 2, 3]);
    });

    it("returns an empty array for count 0", () => {
        expect(cycleItems({ array: [1], count: 0 })).toEqual([]);
    });

    it("returns an empty array for an empty array", () => {
        expect(cycleItems({ array: [], count: 5 })).toEqual([]);
    });

    it("keeps array items as they are", () => {
        const item = { id: 1 };
        const result = cycleItems({ array: [item], count: 2 });

        expect(result[0]).toBe(item);
        expect(result[1]).toBe(item);
    });

    it("does not mutate the input", () => {
        const array = [1, 2];
        cycleItems({ array, count: 3 });

        expect(array).toEqual([1, 2]);
    });

    it("builds exactly 1,000,000 items and rejects one more", () => {
        expect(cycleItems({ array: [0], count: 1_000_000 })).toHaveLength(
            1_000_000,
        );
        expect(() => cycleItems({ array: [0], count: 1_000_001 })).toThrow(
            new RangeError(
                "cycleItems: the call would create more than 1000000 items",
            ),
        );
    });

    it.each([-1, 1.5, Number.NaN, Number.POSITIVE_INFINITY])(
        "throws RangeError for count %s",
        (count) => {
            expect(() => cycleItems({ array: [1], count })).toThrow(
                new RangeError(
                    `cycleItems: count must be a non-negative integer, received ${count}`,
                ),
            );
        },
    );
});
