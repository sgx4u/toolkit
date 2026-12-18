import { describe, expect, expectTypeOf, it } from "vitest";
import { binItems } from "./bin-items.js";

describe("binItems", () => {
    it("builds equal-width bins from binCount", () => {
        expect(binItems({ array: [1, 2, 3, 4, 5], binCount: 2 })).toEqual([
            { start: 1, end: 3, count: 2, items: [1, 2] },
            { start: 3, end: 5, count: 3, items: [3, 4, 5] },
        ]);
    });

    it("puts the smallest value in the first bin and the largest in the last", () => {
        const bins = binItems({ array: [0, 5, 10], binCount: 5 });

        expect(bins?.map((bin) => bin.count)).toEqual([1, 0, 1, 0, 1]);
        expect(bins?.[0]?.start).toBe(0);
        expect(bins?.[4]?.end).toBe(10);
    });

    it("builds bins of binWidth and extends the last past end", () => {
        expect(binItems({ array: [0, 1, 2, 3, 4, 5], binWidth: 2 })).toEqual([
            { start: 0, end: 2, count: 2, items: [0, 1] },
            { start: 2, end: 4, count: 2, items: [2, 3] },
            { start: 4, end: 6, count: 2, items: [4, 5] },
        ]);
        expect(binItems({ array: [0, 5], binWidth: 2 })?.at(-1)).toEqual({
            start: 4,
            end: 6,
            count: 1,
            items: [5],
        });
    });

    it("reads decimal edges as they were meant to be", () => {
        const bins = binItems({ array: [0, 0.1, 0.2, 0.3], binWidth: 0.1 });

        expect(bins?.map((bin) => [bin.start, bin.end])).toEqual([
            [0, 0.1],
            [0.1, 0.2],
            [0.2, 0.3],
        ]);
        expect(bins?.map((bin) => bin.items)).toEqual([[0], [0.1], [0.2, 0.3]]);
        expect(
            binItems({ array: [0, 0.3], binCount: 3 })?.map((bin) => bin.end),
        ).toEqual([0.1, 0.2, 0.3]);
    });

    it("keeps non-terminating edges as the nearest number", () => {
        const bins = binItems({ array: [0, 1], binCount: 3 });

        expect(bins?.map((bin) => bin.end)).toEqual([1 / 3, 2 / 3, 1]);
    });

    it("excludes values outside start and end", () => {
        const bins = binItems({
            array: [-5, 1, 2, 3, 9],
            start: 1,
            end: 3,
            binCount: 2,
        });

        expect(bins).toEqual([
            { start: 1, end: 2, count: 1, items: [1] },
            { start: 2, end: 3, count: 2, items: [2, 3] },
        ]);
    });

    it("defaults start to the smallest value and end to the largest", () => {
        expect(binItems({ array: [2, 8], end: 20, binCount: 1 })).toEqual([
            { start: 2, end: 20, count: 2, items: [2, 8] },
        ]);
        expect(binItems({ array: [2, 8], start: 0, binCount: 1 })).toEqual([
            { start: 0, end: 8, count: 2, items: [2, 8] },
        ]);
    });

    it("bins by a property key or a function and keeps the items", () => {
        const items = [{ n: 1 }, { n: 4 }, { n: 5 }];

        expect(binItems({ array: items, by: "n", binCount: 2 })).toEqual([
            { start: 1, end: 3, count: 1, items: [items[0]] },
            { start: 3, end: 5, count: 2, items: [items[1], items[2]] },
        ]);
        expect(
            binItems({
                array: items,
                by: (item) => item.n * 10,
                binCount: 1,
            })?.[0]?.count,
        ).toBe(3);
    });

    it("keeps items in array order inside a bin", () => {
        const bins = binItems({ array: [3, 1, 2], binCount: 1 });

        expect(bins?.[0]?.items).toEqual([3, 1, 2]);
    });

    it("gives bins of width 1 when all values are equal and binCount is set", () => {
        expect(binItems({ array: [5, 5], binCount: 2 })).toEqual([
            { start: 5, end: 6, count: 2, items: [5, 5] },
            { start: 6, end: 7, count: 0, items: [] },
        ]);
    });

    it("gives one bin of binWidth when all values are equal", () => {
        expect(binItems({ array: [5], binWidth: 2 })).toEqual([
            { start: 5, end: 7, count: 1, items: [5] },
        ]);
    });

    it("handles negative values", () => {
        expect(binItems({ array: [-4, -2, 0], binCount: 2 })).toEqual([
            { start: -4, end: -2, count: 1, items: [-4] },
            { start: -2, end: 0, count: 2, items: [-2, 0] },
        ]);
    });

    it("returns undefined for an empty array", () => {
        expect(binItems({ array: [], binCount: 2 })).toBeUndefined();
    });

    it("does not mutate the input", () => {
        const array = [3, 1, 2];
        binItems({ array, binCount: 2 });

        expect(array).toEqual([3, 1, 2]);
    });

    it("builds up to one million bins and throws RangeError past that", () => {
        expect(binItems({ array: [0, 1], binCount: 1_000_000 })).toHaveLength(
            1_000_000,
        );
        expect(() => binItems({ array: [0, 1], binCount: 1_000_001 })).toThrow(
            RangeError,
        );
        expect(() => binItems({ array: [0, 1], binWidth: 1e-7 })).toThrow(
            RangeError,
        );
    });

    it("throws RangeError when binCount is not a positive integer", () => {
        for (const binCount of [0, -1, 1.5, Number.NaN]) {
            expect(() => binItems({ array: [1], binCount })).toThrow(
                RangeError,
            );
        }
        expect(() => binItems({ array: [1], binCount: 0 })).toThrow(
            "binItems: binCount must be a positive integer, received 0",
        );
    });

    it("throws RangeError when binWidth is not a positive number", () => {
        for (const binWidth of [0, -1, Number.NaN]) {
            expect(() => binItems({ array: [1], binWidth })).toThrow(
                RangeError,
            );
        }
    });

    it("throws RangeError when end is below start", () => {
        expect(() =>
            binItems({ array: [1, 5], binCount: 1, start: 4, end: 2 }),
        ).toThrow("binItems: end must be at least start 4, received 2");
        expect(() => binItems({ array: [1, 5], binCount: 1, end: 0 })).toThrow(
            "binItems: end must be at least start 1, received 0",
        );
        expect(() =>
            binItems({ array: [1, 5], binCount: 1, start: 9 }),
        ).toThrow("binItems: end must be at least start 9, received 5");
    });

    it("types the items of each bin as the array's items", () => {
        const plain = binItems({ array: [1, 2], binCount: 2 })!;
        const keyed = binItems({ array: [{ n: 1 }], by: "n", binCount: 1 })!;

        expectTypeOf(plain[0]!.items).toEqualTypeOf<number[]>();
        expectTypeOf(keyed[0]!.items).toEqualTypeOf<{ n: number }[]>();
    });

    it("does not compile for an array that is not numbers without by", () => {
        const compileOnly = (): void => {
            // @ts-expect-error -- an array that is not numbers needs `by`
            binItems({ array: ["1", "2"], binCount: 2 });
        };

        expect(compileOnly).toBeTypeOf("function");
    });
});
