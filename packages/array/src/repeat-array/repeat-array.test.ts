import { describe, expect, it } from "vitest";
import { repeatArray } from "./repeat-array.js";

describe("repeatArray", () => {
    it("joins `times` copies end to end", () => {
        expect(repeatArray({ array: [1, 2], times: 3 })).toEqual([
            1, 2, 1, 2, 1, 2,
        ]);
    });

    it("returns an empty array for `times` 0", () => {
        expect(repeatArray({ array: [1, 2], times: 0 })).toEqual([]);
    });

    it("returns a copy for `times` 1", () => {
        const array = [1, 2];
        const result = repeatArray({ array, times: 1 });

        expect(result).toEqual([1, 2]);
        expect(result).not.toBe(array);
    });

    it("returns an empty array for an empty array, even for a huge `times`", () => {
        expect(repeatArray({ array: [], times: 5 })).toEqual([]);
        expect(repeatArray({ array: [], times: 1e12 })).toEqual([]);
    });

    it("keeps array items as they are", () => {
        const item = { id: 1 };
        const result = repeatArray({ array: [item], times: 2 });

        expect(result[0]).toBe(item);
        expect(result[1]).toBe(item);
    });

    it("does not mutate the input", () => {
        const array = [1, 2];
        repeatArray({ array, times: 2 });

        expect(array).toEqual([1, 2]);
    });

    it("builds exactly 1,000,000 items and rejects one more", () => {
        expect(repeatArray({ array: [0], times: 1_000_000 })).toHaveLength(
            1_000_000,
        );
        expect(() => repeatArray({ array: [0, 1], times: 500_001 })).toThrow(
            new RangeError(
                "repeatArray: the call would create more than 1000000 items",
            ),
        );
    });

    it.each([-1, 1.5, Number.NaN, Number.POSITIVE_INFINITY])(
        "throws RangeError for times %s",
        (times) => {
            expect(() => repeatArray({ array: [1], times })).toThrow(
                new RangeError(
                    `repeatArray: times must be a non-negative integer, received ${times}`,
                ),
            );
        },
    );
});
