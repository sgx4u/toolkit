import { describe, expect, it } from "vitest";
import { createRange } from "./create-range.js";

describe("createRange", () => {
    it("counts from 0 up to but not including end", () => {
        expect(createRange(3)).toEqual([0, 1, 2]);
        expect(createRange(0)).toEqual([]);
        expect(createRange(1)).toEqual([0]);
    });

    it("uses start, step, and an exclusive end", () => {
        expect(createRange({ start: 1, end: 4 })).toEqual([1, 2, 3]);
        expect(createRange({ start: 0, end: 1, step: 0.5 })).toEqual([0, 0.5]);
        expect(createRange({ start: 5, end: 1, step: -1 })).toEqual([
            5, 4, 3, 2,
        ]);
    });

    it("includes the end when it lands on a step", () => {
        expect(createRange({ start: 0, end: 3, inclusive: true })).toEqual([
            0, 1, 2, 3,
        ]);
        expect(
            createRange({ start: 0, end: 1, step: 0.5, inclusive: true }),
        ).toEqual([0, 0.5, 1]);
        expect(
            createRange({ start: 5, end: 1, step: -1, inclusive: true }),
        ).toEqual([5, 4, 3, 2, 1]);
        expect(createRange({ start: 3, end: 3, inclusive: true })).toEqual([3]);
        expect(createRange({ start: 3, end: 3 })).toEqual([]);
    });

    it("includes a fractional end that lands on a step", () => {
        const values = createRange({
            start: 0,
            end: 0.6,
            step: 0.2,
        });
        expect(values).toHaveLength(3);
        expect(values[0]).toBe(0);
        expect(values[2]).toBeCloseTo(0.4);

        const inclusive = createRange({
            start: 0,
            end: 1,
            step: 0.1,
            inclusive: true,
        });
        expect(inclusive).toHaveLength(11);
        expect(inclusive[0]).toBe(0);
        expect(inclusive[10]).toBeCloseTo(1);
    });

    it("returns an empty array when the step points the wrong way", () => {
        expect(createRange(-3)).toEqual([]);
        expect(createRange({ start: 0, end: 5, step: -1 })).toEqual([]);
        expect(createRange({ start: 5, end: 0, step: 1 })).toEqual([]);
    });

    it("stops before an end that does not land on a step", () => {
        expect(createRange(1.5)).toEqual([0, 1]);
        const thirds = createRange({ start: 0, end: 1, step: 0.3 });
        expect(thirds).toHaveLength(4);
        expect(thirds[0]).toBe(0);
        expect(thirds[1]).toBeCloseTo(0.3);
        expect(thirds[3]).toBeCloseTo(0.9);
        const inclusiveThirds = createRange({
            start: 0,
            end: 1,
            step: 0.3,
            inclusive: true,
        });
        expect(inclusiveThirds).toEqual(thirds);
    });

    it("throws when a bound is not a finite number", () => {
        expect(() => createRange(Number.POSITIVE_INFINITY)).toThrow(RangeError);
        expect(() => createRange(Number.NaN)).toThrow(RangeError);
        expect(() => createRange("3" as never)).toThrow(TypeError);
        expect(() => createRange(null as never)).toThrow(TypeError);
        expect(() => createRange({} as never)).toThrow(TypeError);
        expect(() => createRange({ start: "0", end: 3 } as never)).toThrow(
            TypeError,
        );
        expect(() => createRange({ end: Number.NEGATIVE_INFINITY })).toThrow(
            RangeError,
        );
    });

    it("throws when step is 0", () => {
        expect(() => createRange({ end: 3, step: 0 })).toThrow(RangeError);
        expect(() => createRange({ start: 1, end: 1, step: 0 })).toThrow(
            'createRange: expected "step" to be a non-zero finite number, but received 0.',
        );
    });

    it("throws when the range is longer than one million values", () => {
        expect(() => createRange(1_000_001)).toThrow(
            'createRange: expected "end" to be small enough to build at most 1000000 values, not 1000001, but received 1000001.',
        );
        expect(createRange(3)).toHaveLength(3);
    });
});

describe("createRange limits and rounding", () => {
    it("throws when the distance between the bounds overflows to Infinity", () => {
        expect(() => createRange({ start: -1e308, end: 1e308 })).toThrow(
            RangeError,
        );
    });

    it("throws when including the end would exceed one million values", () => {
        expect(() => createRange({ end: 1_000_000, inclusive: true })).toThrow(
            'createRange: expected "end" to be small enough to build at most 1000000 values, not 1000001, but received 1000000.',
        );
        expect(createRange({ end: 1_000_000 })).toHaveLength(1_000_000);
    });

    it("throws TypeError when inclusive is present and is not a boolean", () => {
        expect(() =>
            createRange({ end: 3, inclusive: "yes" as never }),
        ).toThrow(
            'createRange: expected "inclusive" to be a boolean, but received "yes".',
        );
        expect(() => createRange({ end: 3, inclusive: 1 as never })).toThrow(
            'createRange: expected "inclusive" to be a boolean, but received 1.',
        );
        expect(createRange({ end: 3, inclusive: undefined as never })).toEqual([
            0, 1, 2,
        ]);
    });

    it("includes the end when float rounding lands just past it", () => {
        const values = createRange({
            start: -1255495108.6895225,
            end: 0.442904221489961,
            step: 8214.11819172518,
            inclusive: true,
        });
        expect(values).toHaveLength(152847);
        expect(values[152846]).toBeCloseTo(0.442904221489961, 4);
    });

    it("keeps an inclusive end when the step count rounds just below a whole number", () => {
        const values = createRange({
            start: 0,
            end: 0.3,
            step: 0.1,
            inclusive: true,
        });
        expect(values).toHaveLength(4);
        expect(values[3]).toBeCloseTo(0.3, 12);
        expect(
            createRange({ start: 0, end: 0.6, step: 0.1, inclusive: true }),
        ).toHaveLength(7);
        expect(createRange({ start: 0, end: 0.3, step: 0.1 })).toHaveLength(3);
    });

    it("leaves out an exclusive end that rounding puts just below it", () => {
        expect(createRange({ start: 0.7, end: 0.8, step: 0.1 })).toEqual([0.7]);
        expect(createRange({ start: 1.4, end: 1.6, step: 0.1 })).toHaveLength(
            2,
        );
    });

    it("keeps start when end is a tiny fraction of a step away", () => {
        expect(createRange({ start: 0, end: 1e-12 })).toEqual([0]);
        expect(createRange({ start: 0, end: 1e-12, inclusive: true })).toEqual([
            0,
        ]);
    });

    it("builds a range whose bounds are further apart than the largest number", () => {
        const values = createRange({ start: -1e308, end: 1e308, step: 1e303 });
        expect(values).toHaveLength(200_000);
        expect(values.every((value) => Number.isFinite(value))).toBe(true);
        expect(values[0]).toBe(-1e308);
        expect(values[199_999]).toBeCloseTo(1e308 - 1e303, -295);
    });

    it("does not stretch to a whole number that is a real gap away", () => {
        expect(
            createRange({
                start: 0,
                end: 99_999.999_95,
                step: 1,
                inclusive: true,
            }).at(-1),
        ).toBe(99_999);
        expect(
            createRange({ start: 0, end: 100_000.000_05, step: 1 }).at(-1),
        ).toBe(100_000);
    });

    it("lands on the end of a decimal range far from 0", () => {
        expect(
            createRange({
                start: 999_999.444,
                end: 999_999.489,
                step: 0.045,
                inclusive: true,
            }),
        ).toHaveLength(2);
        expect(
            createRange({
                start: -999_999.045,
                end: -999_999.041,
                step: 0.004,
            }),
        ).toHaveLength(1);
    });

    it("keeps the tolerance for a descending range", () => {
        expect(
            createRange({
                start: -999_999.444,
                end: -999_999.489,
                step: -0.045,
                inclusive: true,
            }),
        ).toHaveLength(2);
        expect(
            createRange({ start: 0, end: -0.3, step: -0.1, inclusive: true }),
        ).toHaveLength(4);
    });

    it("keeps every whole step when the bounds are large next to the step", () => {
        expect(
            createRange({ start: 1e12, end: 1e12 + 10.3, step: 1 }),
        ).toHaveLength(11);
        expect(
            createRange({
                start: 1e12,
                end: 1e12 + 10.6,
                step: 1,
                inclusive: true,
            }),
        ).toHaveLength(11);
        expect(
            createRange({
                start: 7_507_080,
                end: 7_507_080.124_873,
                step: 0.000_044,
            }),
        ).toHaveLength(2839);
    });

    it("keeps a count that is a few hundredths of a step from whole at large bounds", () => {
        expect(
            createRange({ start: 1e12, end: 1e12 + 10.003, step: 1 }),
        ).toHaveLength(11);
        expect(
            createRange({ start: 1000, end: 1000 + 10.003e-9, step: 1e-9 }),
        ).toHaveLength(11);
        const inclusive = createRange({
            start: 1e12,
            end: 1e12 + 9.997,
            step: 1,
            inclusive: true,
        });
        expect(inclusive).toHaveLength(10);
        expect(inclusive.at(-1)).toBeLessThanOrEqual(1e12 + 9.997);
        const descending = createRange({
            start: -1e12,
            end: -1e12 - 9.997,
            step: -1,
            inclusive: true,
        });
        expect(descending).toHaveLength(10);
        expect(descending.at(-1)).toBeGreaterThanOrEqual(-1e12 - 9.997);
    });

    it("returns end itself as the last value of an inclusive range that lands on it", () => {
        expect(
            createRange({ start: 0, end: 0.3, step: 0.1, inclusive: true }),
        ).toEqual([0, 0.1, 0.2, 0.3]);
        expect(
            createRange({ start: 1, end: 0.7, step: -0.1, inclusive: true }).at(
                -1,
            ),
        ).toBe(0.7);
        expect(createRange({ start: 0, end: 0.3, step: 0.1 })).toHaveLength(3);
    });

    it("never passes end when the bounds are so large that the count rounds", () => {
        const roundedUp = createRange({
            start: 1e15,
            end: 1e15 + 9.625,
            step: 1,
            inclusive: true,
        });
        expect(roundedUp).toHaveLength(11);
        expect(roundedUp.at(-1)).toBe(1e15 + 9.625);
        expect(
            createRange({ start: 1e15, end: 1e15 + 9.625, step: 1 }).at(-1),
        ).toBe(1e15 + 9);
    });

    it("returns end itself at the end of a range whose bounds are further apart than the largest number", () => {
        const maximum = Number.MAX_VALUE;
        expect(
            createRange({
                start: -maximum,
                end: maximum,
                step: maximum / 3,
                inclusive: true,
            }).at(-1),
        ).toBe(maximum);
        expect(
            createRange({
                start: maximum,
                end: -maximum,
                step: -maximum / 3,
                inclusive: true,
            }).at(-1),
        ).toBe(-maximum);
    });
});

describe("createRange limit error names the argument that drives the count", () => {
    it("names step when the step is not 1", () => {
        expect(() => createRange({ end: 1, step: 1e-9 })).toThrow(
            new RangeError(
                'createRange: expected "step" to be small enough to build at most 1000000 values, not 1000000000, but received 1e-9.',
            ),
        );
    });

    it("names end when the step is 1", () => {
        expect(() => createRange({ end: 2_000_000 })).toThrow(
            new RangeError(
                'createRange: expected "end" to be small enough to build at most 1000000 values, not 2000000, but received 2000000.',
            ),
        );
    });

    it("names start when it is the bound farther from zero", () => {
        expect(() => createRange({ start: -1e9, end: 0 })).toThrow(
            new RangeError(
                'createRange: expected "start" to be small enough to build at most 1000000 values, not 1000000000, but received -1000000000.',
            ),
        );
        expect(() => createRange({ start: 1e9, end: 0, step: -1 })).toThrow(
            new RangeError(
                'createRange: expected "start" to be small enough to build at most 1000000 values, not 1000000000, but received 1000000000.',
            ),
        );
    });
});
