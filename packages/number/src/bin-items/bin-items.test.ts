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

    it("centres a range of width 1 on equal values when binCount is set", () => {
        expect(binItems({ array: [5, 5, 5], binCount: 1 })).toEqual([
            { start: 4.5, end: 5.5, count: 3, items: [5, 5, 5] },
        ]);
        const bins = binItems({ array: [5, 5, 5], binCount: 3 })!;

        expect(bins.map((bin) => bin.count)).toEqual([0, 3, 0]);
        expect(bins[0]!.start).toBe(4.5);
        expect(bins[2]!.end).toBe(5.5);
    });

    it("keeps clean edges around an equal decimal value", () => {
        expect(binItems({ array: [0.123], binCount: 2 })).toEqual([
            { start: -0.377, end: 0.123, count: 0, items: [] },
            { start: 0.123, end: 0.623, count: 1, items: [0.123] },
        ]);
    });

    it("widens a flat range to exactly 0.5 on each side of a long decimal", () => {
        const bins = binItems({ array: [81.37010941281915], binCount: 7 })!;

        expect(bins[0]!.start).toBe(80.87010941281915);
        expect(bins[6]!.end).toBe(81.87010941281915);
    });

    it("widens a flat range away from a given edge", () => {
        const edges = (range: { start?: number; end?: number }): number[][] =>
            binItems({ array: [5], binCount: 1, ...range })!.map((bin) => [
                bin.start,
                bin.end,
            ]);

        expect(edges({ start: 5 })).toEqual([[5, 6]]);
        expect(edges({ end: 5 })).toEqual([[4, 5]]);
        expect(edges({ start: 5, end: 5 })).toEqual([[5, 6]]);
    });

    it("leaves out values beside a flat given range", () => {
        expect(
            binItems({ array: [4.8, 5, 5.2], start: 5, end: 5, binCount: 1 }),
        ).toEqual([{ start: 5, end: 6, count: 1, items: [5] }]);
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
            new RangeError(
                "binItems: the call would create more than 1000000 bins",
            ),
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

    it.each([
        { array: [0.1 * 3, 1 / 3, 2 / 3], binCount: 2 },
        {
            array: [
                93.26046905166491, 28.703351332202253, 17.225840323244146,
                14.698312764381205,
            ],
            binCount: 5,
        },
        { array: [0.1 * 3, 1 / 3, 2 / 3], binWidth: (2 / 3 - 0.1 * 3) / 3 },
    ])(
        "keeps the smallest and largest value inside the edges of %o",
        (input) => {
            const bins = binItems(input)!;

            expect(bins[0]!.start).toBe(Math.min(...input.array));
            expect(bins.at(-1)!.end).toBeGreaterThanOrEqual(
                Math.max(...input.array),
            );
            if ("binCount" in input) {
                expect(bins.at(-1)!.end).toBe(Math.max(...input.array));
            }
        },
    );

    it.each([
        ["start", Number.NaN],
        ["start", -Infinity],
        ["end", Number.NaN],
        ["end", Infinity],
    ])("throws RangeError when %s is %s", (name, value) => {
        const error = new RangeError(
            `binItems: ${name} must be a finite number, received ${value}`,
        );

        expect(() =>
            binItems({ array: [1, 2], binCount: 2, [name]: value }),
        ).toThrow(error);
        expect(() =>
            binItems({ array: [], binWidth: 1, [name]: value }),
        ).toThrow(error);
    });

    it("throws RangeError instead of building bins with no width", () => {
        expect(() => binItems({ array: [1.7e18], binCount: 2 })).toThrow(
            new RangeError(
                "binItems: binCount must be a size that leaves every bin wider than 0, received 2",
            ),
        );
        expect(() => binItems({ array: [1.7e18], binWidth: 1 })).toThrow(
            new RangeError(
                "binItems: binWidth must be a size that leaves every bin wider than 0, received 1",
            ),
        );
    });

    it("throws RangeError when the edges cannot be worked out", () => {
        expect(() => binItems({ array: [1e-320, 1], binCount: 2 })).toThrow(
            "binItems: binCount must be a size that leaves every bin wider than 0, received 2",
        );
    });

    it.each([
        { array: [8.3, 8.5, 8.884673743967282] },
        { array: [8.3, 8.5], end: 8.884673743967282 },
    ])("keeps the edges of a width beside a noisy end", (input) => {
        const bins = binItems({ ...input, binWidth: 0.1 })!;
        expect(bins.map((bin) => bin.start)).toEqual([
            8.3, 8.4, 8.5, 8.6, 8.7, 8.8,
        ]);
        expect(bins[2]!.items).toEqual([8.5]);
    });

    it.each([
        { array: [0, 1], binWidth: 1 / 3, count: 3 },
        { array: [0, 1], binWidth: 1 / 7, count: 7 },
        { array: [0, 1], binWidth: 1 / 9, count: 9 },
        { array: [1, 2], binWidth: 1 / 3, count: 3 },
    ])(
        "adds no bin for a width with many decimals in %o",
        ({ array, binWidth, count }) => {
            const bins = binItems({ array, binWidth })!;

            expect(bins).toHaveLength(count);
            expect(bins.at(-1)!.end).toBe(array[1]);
            expect(bins.at(-1)!.items).toEqual([array[1]]);
        },
    );

    it("adds a bin for a value just above an edge", () => {
        const bins = binItems({ array: [0, 0.3001], binWidth: 0.1 })!;

        expect(bins.map((bin) => bin.end)).toEqual([0.1, 0.2, 0.3, 0.4]);
        expect(bins[3]!.items).toEqual([0.3001]);
    });

    it("adds no bin for an end that lies on an edge", () => {
        for (const end of [0.07, 0.57, 1.1, 1.15, 4.35]) {
            const bins = binItems({ array: [0, end], binWidth: 0.01 })!;
            expect(bins).toHaveLength(Math.round(end * 100));
        }
    });

    it("names a binWidth that is not positive, also for an empty array", () => {
        for (const array of [[], [1, 5]]) {
            expect(() => binItems({ array, binWidth: -1 })).toThrow(
                "binItems: binWidth must be a positive number, received -1",
            );
        }
    });
});
