import { describe, expect, it } from "vitest";
import { binItems } from "./bin-items.js";

describe("binItems", () => {
    it("returns undefined for an empty array or a non-array", () => {
        expect(binItems({ array: [], binCount: 2 })).toBeUndefined();
        expect(binItems({ array: "no", binCount: 2 } as never)).toBeUndefined();
    });

    it("splits the data into equal bins and closes the last bin", () => {
        const values = Object.freeze([1, 2, 3, 4, 5]);
        const bins = binItems({ array: values, binCount: 2 });
        expect(bins).toEqual([
            { start: 1, end: 3, count: 2, items: [1, 2] },
            { start: 3, end: 5, count: 3, items: [3, 4, 5] },
        ]);
        expect(bins).not.toBe(values);
        expect(values).toEqual([1, 2, 3, 4, 5]);
    });

    it("uses width 1 when every value is the same and binCount is set", () => {
        const bins = binItems({ array: [5, 5], binCount: 2 });
        expect(bins?.[0]).toEqual({
            start: 5,
            end: 6,
            count: 2,
            items: [5, 5],
        });
        expect(bins?.[1]).toEqual({ start: 6, end: 7, count: 0, items: [] });
    });

    it("sizes bins from binWidth and excludes values outside the range", () => {
        const bins = binItems({
            array: [1, 2, 10],
            binWidth: 5,
            start: 0,
            end: 5,
        });
        expect(bins).toHaveLength(1);
        expect(bins?.[0]?.items).toEqual([1, 2]);
        expect(bins?.[0]?.count).toBe(2);
    });

    it("throws when the bin size is missing, duplicated, or not positive", () => {
        expect(() => binItems({ array: [1, 2] })).toThrow(RangeError);
        expect(() =>
            binItems({ array: [1, 2], binCount: 2, binWidth: 1 }),
        ).toThrow(RangeError);
        expect(() => binItems({ array: [1, 2], binCount: 0 })).toThrow(
            RangeError,
        );
        expect(() => binItems({ array: [1, 2], binWidth: -1 })).toThrow(
            RangeError,
        );
        expect(() =>
            binItems({ array: [1, 2], binCount: 1, end: 0, start: 3 }),
        ).toThrow(RangeError);
    });
});

describe("binItems validation and edge cases", () => {
    it.each([{ scenario: "null arguments", input: null }])(
        "returns undefined for $scenario",
        ({ input }) => {
            expect(binItems(input as never)).toBeUndefined();
        },
    );

    it("reads the numbers to bin through the by iteratee", () => {
        const bins = binItems({
            array: [{ n: 3 }, { n: 1 }, { n: 2 }],
            by: "n",
            binCount: 1,
        });
        expect(bins).toEqual([
            {
                start: 1,
                end: 3,
                count: 3,
                items: [{ n: 3 }, { n: 1 }, { n: 2 }],
            },
        ]);
    });

    it("throws a type error when by is not an iteratee", () => {
        expect(() =>
            binItems({ array: [1], by: 5 as never, binCount: 1 }),
        ).toThrow(TypeError);
    });

    it("finds the minimum when it is not the first value", () => {
        expect(binItems({ array: [3, 1, 2], binCount: 1 })?.[0]?.start).toBe(1);
    });

    it("throws a range error when the data maximum is below start", () => {
        expect(() =>
            binItems({ array: [1, 2], binCount: 1, start: 5 }),
        ).toThrow(RangeError);
    });

    it.each([
        { scenario: "binWidth is a string", options: { binWidth: "1" } },
        { scenario: "start is a string", options: { binCount: 1, start: "1" } },
        { scenario: "end is a string", options: { binCount: 1, end: "1" } },
    ])("throws a type error when $scenario", ({ options }) => {
        expect(() => binItems({ array: [1, 2], ...options } as never)).toThrow(
            TypeError,
        );
    });

    it.each([
        { scenario: "start is Infinity", options: { start: Infinity } },
        { scenario: "end is NaN", options: { end: Number.NaN } },
    ])("throws a range error when $scenario", ({ options }) => {
        expect(() =>
            binItems({ array: [1, 2], binCount: 1, ...options }),
        ).toThrow(RangeError);
    });

    it("builds one bin from binWidth when every value is the same", () => {
        expect(binItems({ array: [5, 5], binWidth: 2 })).toEqual([
            { start: 5, end: 5, count: 2, items: [5, 5] },
        ]);
    });

    it("throws when binWidth would need more bins than a safe integer", () => {
        expect(() => binItems({ array: [0, 1e300], binWidth: 1 })).toThrow(
            RangeError,
        );
    });

    it("keeps a value just below end in the last bin despite rounding", () => {
        const bins = binItems({
            array: [0.9999999999999999],
            binCount: 1,
            start: 0.3,
            end: 1,
        });
        expect(bins?.[0]?.items).toEqual([0.9999999999999999]);
    });

    function expectItemsWithinTheirBins(
        bins: ReturnType<typeof binItems<number>>,
    ): void {
        const list = bins ?? [];
        list.forEach((bin, index) => {
            const isLast = index === list.length - 1;
            for (const item of bin.items) {
                expect(item).toBeGreaterThanOrEqual(bin.start);
                if (isLast) {
                    expect(item).toBeLessThanOrEqual(bin.end);
                } else {
                    expect(item).toBeLessThan(bin.end);
                }
            }
        });
    }

    it("puts a value on a rounded edge in the bin that starts there", () => {
        const bins = binItems({ array: [0, 0.6, 10], binWidth: 0.1 });
        expectItemsWithinTheirBins(bins);
        bins?.slice(1).forEach((bin, index) => {
            expect(bin.start).toBe(bins[index]?.end);
        });

        expectItemsWithinTheirBins(
            binItems({ array: [0, 2.4, 10], binCount: 25 }),
        );
    });

    it("does not add a bin for a span a rounding error over whole bins", () => {
        const bins = binItems({ array: [0, 0.1 + 0.2], binWidth: 0.1 });
        expect(bins).toHaveLength(3);
        expect(bins?.[2]?.items).toEqual([0.1 + 0.2]);
        expectItemsWithinTheirBins(bins);
    });

    it("keeps every item within its bin's edges", () => {
        for (const width of [0.1, 0.3, 0.7, 1.1]) {
            const array = Array.from({ length: 101 }, (_, index) => index / 10);
            expectItemsWithinTheirBins(binItems({ array, binWidth: width }));
        }

        for (const binCount of [3, 7, 13, 25]) {
            const array = Array.from({ length: 101 }, (_, index) => index / 10);
            expectItemsWithinTheirBins(binItems({ array, binCount }));
        }
    });

    it("bins values whose span overflows to Infinity", () => {
        const bins = binItems({ array: [-1e308, 1e308], binCount: 2 });
        expect(bins?.map((bin) => bin.items)).toEqual([[-1e308], [1e308]]);
    });

    it("puts values whose span overflows into a single bin", () => {
        const bins = binItems({ array: [-1e308, 1e308], binCount: 1 });
        expect(bins?.map((bin) => bin.items)).toEqual([[-1e308, 1e308]]);
    });

    it("keeps every edge finite and ordered when the span overflows across three or more bins", () => {
        const bins = binItems({
            array: [-1.7e308, 0, 3e307, 1.7e308, 1e308],
            binCount: 3,
        });
        expect(bins?.map((bin) => bin.count)).toEqual([1, 2, 2]);
        const edges = bins?.flatMap((bin) => [bin.start, bin.end]) ?? [];
        expect(edges.every((edge) => Number.isFinite(edge))).toBe(true);
        expect(edges).toEqual([...edges].sort((left, right) => left - right));
        expect(bins?.at(-1)?.end).toBe(1.7e308);
    });

    it("keeps an extended last edge finite when a bin width would pass the largest number", () => {
        const bins = binItems({ array: [0, 1.7e308], binWidth: 1e308 });
        expect(bins?.map((bin) => bin.count)).toEqual([1, 1]);
        expect(bins?.at(-1)?.end).toBe(1.7e308);
    });

    it("places values when the bin width rounds to 0", () => {
        expect(
            binItems({ array: [0, 5e-324], binCount: 2 })?.map(
                (bin) => bin.count,
            ),
        ).toEqual([0, 2]);
        expect(
            binItems({ array: [1e-323, 0], binCount: 4 })?.reduce(
                (total, bin) => total + bin.count,
                0,
            ),
        ).toBe(2);
    });

    it("throws before building more than 1,000,000 bins", () => {
        expect(() => binItems({ array: [0, 1], binCount: 1_000_001 })).toThrow(
            new RangeError(
                'binItems: expected "binCount" to be a value that gives from 1 through 1000000 bins, but received 1000001.',
            ),
        );
        expect(() => binItems({ array: [0, 1], binWidth: 1e-7 })).toThrow(
            RangeError,
        );
    });

    it("gives every bin the requested width when the span is a real gap past a whole number", () => {
        const bins = binItems({ array: [0, 100_000.000_05], binWidth: 1 });
        expect(bins).toHaveLength(100_001);
        expect(bins?.at(-1)).toMatchObject({ start: 100_000, end: 100_001 });
    });

    it("bins by width when the bounds are near the largest number", () => {
        const bins = binItems({
            array: [-1.7e308, 1.7e308],
            binWidth: 1.7e308,
        });
        expect(bins?.map((bin) => [bin.start, bin.end, bin.count])).toEqual([
            [-1.7e308, 0, 1],
            [0, 1.7e308, 1],
        ]);
    });

    it("keeps the bin count for a tiny width far from 0", () => {
        expect(
            binItems({
                array: [1e6, 1e6 + 1e-7],
                binWidth: 1e-9,
            }),
        ).toHaveLength(100);
    });

    it("counts width bins exactly for decimal bounds far from 0", () => {
        expect(
            binItems({ array: [999_999.662, 999_999.67], binWidth: 0.002 }),
        ).toHaveLength(4);
    });

    it("asks for the arguments object when given a bare array", () => {
        expect(() => binItems([1, 2] as never)).toThrow(
            new TypeError(
                'binItems: expected "arguments" to be an arguments object such as { array, binCount }, not a bare array, but received an array of length 2.',
            ),
        );
    });

    it("keeps every width bin when the bounds are large next to the width", () => {
        expect(
            binItems({ array: [1e12, 1e12 + 10.3], binWidth: 1 }),
        ).toHaveLength(11);
        expect(
            binItems({
                array: [-8_553_190, -8_553_179.339_49],
                binWidth: 0.005_75,
            }),
        ).toHaveLength(1855);
    });

    it("rejects a width so small next to huge bounds that the count is not finite", () => {
        expect(() =>
            binItems({ array: [1e300, 2e300], binWidth: 1e-10 }),
        ).toThrow(
            new RangeError(
                'binItems: expected "binWidth" to be a value that gives from 1 through 1000000 bins, but received 1e-10.',
            ),
        );
        expect(() =>
            binItems({
                array: [1e300, 1.000_000_000_000_000_2e300],
                binWidth: 5e-324,
            }),
        ).toThrow(RangeError);
    });

    it("keeps a bin for a few hundredths of a width at large bounds", () => {
        const bins = binItems({ array: [1e12, 1e12 + 10.003], binWidth: 1 });
        expect(bins).toHaveLength(11);
        expect(bins?.at(-2)?.end).toBe(1e12 + 10);
    });

    it("counts width bins as createRange counts steps at the edge of the tolerance", () => {
        expect(
            binItems({
                array: [-0.003_186_84, 3.426_778_160_000_003],
                binWidth: 0.000_295,
            }),
        ).toHaveLength(11_628);
    });
});

describe("binItems option order", () => {
    it.each([
        {
            scenario: "a binCount of 0",
            options: { binCount: 0 },
            error: RangeError,
        },
        {
            scenario: "a negative binWidth",
            options: { binWidth: -1 },
            error: RangeError,
        },
        {
            scenario: "both binCount and binWidth",
            options: { binCount: 2, binWidth: 1 },
            error: RangeError,
        },
        {
            scenario: "neither binCount nor binWidth",
            options: {},
            error: RangeError,
        },
        {
            scenario: "a start that is not a number",
            options: { binCount: 2, start: "0" },
            error: TypeError,
        },
        {
            scenario: "an end before start",
            options: { binCount: 2, start: 2, end: 1 },
            error: RangeError,
        },
        {
            scenario: "a by that is not an iteratee",
            options: { binCount: 2, by: {} },
            error: TypeError,
        },
    ])(
        "throws for $scenario before the array is checked",
        ({ options, error }) => {
            expect(() =>
                binItems({ array: null, ...options } as never),
            ).toThrow(error);
        },
    );
});
