import { describe, expect, it } from "vitest";
import { getConsecutiveRanges } from "./get-consecutive-ranges.js";

describe("getConsecutiveRanges", () => {
    it("groups consecutive integers into inclusive runs", () => {
        expect(getConsecutiveRanges([1, 2, 3, 5, 7, 8])).toEqual([
            [1, 3],
            [5, 5],
            [7, 8],
        ]);
    });

    it("describes the set: sorted, and a repeat counts once", () => {
        expect(getConsecutiveRanges({ array: [8, 1, 3, 2, 2, 7] })).toEqual([
            [1, 3],
            [7, 8],
        ]);
    });

    it("returns an empty array for empty input", () => {
        expect(getConsecutiveRanges([])).toEqual([]);
        expect(getConsecutiveRanges({ array: [] })).toEqual([]);
    });

    it("treats a single number as a run of one", () => {
        expect(getConsecutiveRanges([4])).toEqual([[4, 4]]);
    });

    it("groups negative integers", () => {
        expect(getConsecutiveRanges([-2, -1, 0, 2])).toEqual([
            [-2, 0],
            [2, 2],
        ]);
    });

    it("matches a brute-force grouping of the unique sorted numbers", () => {
        const array = [9, 1, 2, 4, 4, 5, 10, 11, 0];
        const unique = [...new Set(array)].sort((left, right) => left - right);
        const expected: [number, number][] = [];
        for (const value of unique) {
            const last = expected[expected.length - 1];
            if (last !== undefined && value === last[1] + 1) last[1] = value;
            else expected.push([value, value]);
        }

        expect(getConsecutiveRanges(array)).toEqual(expected);
    });

    it("does not mutate the input", () => {
        const array = [3, 1, 2];

        getConsecutiveRanges(array);

        expect(array).toEqual([3, 1, 2]);
    });

    it.each([1.5, Number.NaN, Infinity, Number.MAX_SAFE_INTEGER + 1])(
        "throws RangeError for %s",
        (value) => {
            expect(() => getConsecutiveRanges([1, value])).toThrow(
                new RangeError(
                    `getConsecutiveRanges: each number must be a safe integer, received ${value}`,
                ),
            );
        },
    );
});
