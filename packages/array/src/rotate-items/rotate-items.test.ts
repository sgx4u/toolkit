import { describe, expect, it } from "vitest";
import { rotateItems } from "./rotate-items.js";

describe("rotateItems", () => {
    it("rotates positive steps toward the end", () => {
        expect(rotateItems({ array: [1, 2, 3], steps: 1 })).toEqual([3, 1, 2]);
        expect(rotateItems({ array: [1, 2, 3, 4], steps: 2 })).toEqual([
            3, 4, 1, 2,
        ]);
    });

    it("rotates negative steps toward the start", () => {
        expect(rotateItems({ array: [1, 2, 3], steps: -1 })).toEqual([2, 3, 1]);
    });

    it("uses `steps` modulo the length", () => {
        expect(rotateItems({ array: [1, 2, 3], steps: 4 })).toEqual([3, 1, 2]);
        expect(rotateItems({ array: [1, 2, 3], steps: -4 })).toEqual([2, 3, 1]);
        expect(rotateItems({ array: [1, 2, 3], steps: 3_000_001 })).toEqual([
            3, 1, 2,
        ]);
    });

    it("returns a copy when the distance is a multiple of the length", () => {
        const array = [1, 2, 3];
        const result = rotateItems({ array, steps: 3 });

        expect(result).toEqual([1, 2, 3]);
        expect(result).not.toBe(array);
        expect(rotateItems({ array, steps: 0 })).toEqual([1, 2, 3]);
    });

    it("returns an empty array for an empty array", () => {
        expect(rotateItems({ array: [], steps: 5 })).toEqual([]);
        expect(rotateItems({ array: [], steps: -5 })).toEqual([]);
    });

    it("restores the items when rotated by the negated `steps`", () => {
        const rotated = rotateItems({ array: [1, 2, 3, 4, 5], steps: 2 });

        expect(rotateItems({ array: rotated, steps: -2 })).toEqual([
            1, 2, 3, 4, 5,
        ]);
    });

    it("does not mutate the input", () => {
        const array = [1, 2, 3];
        rotateItems({ array, steps: 1 });

        expect(array).toEqual([1, 2, 3]);
    });

    it.each([1.5, Number.NaN, Number.POSITIVE_INFINITY])(
        "throws RangeError for steps %s",
        (steps) => {
            expect(() => rotateItems({ array: [1, 2], steps })).toThrow(
                new RangeError(
                    `rotateItems: steps must be an integer, received ${steps}`,
                ),
            );
        },
    );
});
