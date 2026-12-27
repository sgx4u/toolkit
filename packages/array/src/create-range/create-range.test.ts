import { describe, expect, it } from "vitest";
import { createRange } from "./create-range.js";

describe("createRange", () => {
    it("counts from 0 to a bare end, excluding it", () => {
        expect(createRange(3)).toEqual([0, 1, 2]);
        expect(createRange(1)).toEqual([0]);
    });

    it("returns an empty range for a bare end of 0 or below", () => {
        expect(createRange(0)).toEqual([]);
        expect(createRange(-3)).toEqual([]);
    });

    it("starts at start and steps by 1 by default", () => {
        expect(createRange({ start: 1, end: 4 })).toEqual([1, 2, 3]);
        expect(createRange({ end: 3 })).toEqual([0, 1, 2]);
    });

    it("steps by step", () => {
        expect(createRange({ start: 0, end: 10, step: 3 })).toEqual([
            0, 3, 6, 9,
        ]);
    });

    it("counts down with a negative step", () => {
        expect(createRange({ start: 5, end: 1, step: -1 })).toEqual([
            5, 4, 3, 2,
        ]);
    });

    it("includes end only when a step lands on it and inclusive is true", () => {
        expect(createRange({ start: 0, end: 3, inclusive: true })).toEqual([
            0, 1, 2, 3,
        ]);
        expect(
            createRange({ start: 0, end: 10, step: 3, inclusive: true }),
        ).toEqual([0, 3, 6, 9]);
        expect(
            createRange({ start: 3, end: 0, step: -1, inclusive: true }),
        ).toEqual([3, 2, 1, 0]);
        expect(createRange({ start: 0, end: 3, inclusive: false })).toEqual([
            0, 1, 2,
        ]);
    });

    it("returns an empty range when step points away from end", () => {
        expect(createRange({ start: 0, end: 5, step: -1 })).toEqual([]);
        expect(createRange({ start: 5, end: 0, step: 1 })).toEqual([]);
        expect(
            createRange({ start: 0, end: 5, step: -1, inclusive: true }),
        ).toEqual([]);
    });

    it("handles start equal to end", () => {
        expect(createRange({ start: 2, end: 2 })).toEqual([]);
        expect(createRange({ start: 2, end: 2, inclusive: true })).toEqual([2]);
        expect(
            createRange({ start: 2, end: 2, step: -1, inclusive: true }),
        ).toEqual([2]);
    });

    it("returns the decimals it was meant to", () => {
        expect(createRange({ start: 0, end: 1, step: 0.1 })).toEqual([
            0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9,
        ]);
        expect(
            createRange({ start: 0, end: 0.3, step: 0.1, inclusive: true }),
        ).toEqual([0, 0.1, 0.2, 0.3]);
        expect(createRange({ start: 0, end: 0.3, step: 0.1 })).toEqual([
            0, 0.1, 0.2,
        ]);
        expect(createRange({ start: 0.1, end: 0.5, step: 0.1 })[2]).toBe(0.3);
        expect(createRange({ start: 1, end: 0, step: -0.1 })).toEqual([
            1, 0.9, 0.8, 0.7, 0.6, 0.5, 0.4, 0.3, 0.2, 0.1,
        ]);
    });

    it("keeps the end out when a step falls short of it", () => {
        expect(createRange({ start: 0, end: 0.25, step: 0.1 })).toEqual([
            0, 0.1, 0.2,
        ]);
        expect(
            createRange({ start: 0, end: 0.25, step: 0.1, inclusive: true }),
        ).toEqual([0, 0.1, 0.2]);
    });

    it("reads decimals written with an exponent", () => {
        expect(createRange({ start: 0, end: 4e-7, step: 1e-7 })).toEqual([
            0, 1e-7, 2e-7, 3e-7,
        ]);
        expect(createRange({ start: 0, end: 4.5e-7, step: 1.5e-7 })).toEqual([
            0, 1.5e-7, 3e-7,
        ]);
        expect(createRange({ start: 0, end: 3e21, step: 1e21 })).toEqual([
            0, 1e21, 2e21,
        ]);
    });

    it("builds up to one million values", () => {
        expect(createRange(1_000_000)).toHaveLength(1_000_000);
    });

    it.each([1, 10, 100, 360, 1000])(
        "counts the steps of end / n up to %s",
        (end) => {
            for (let parts = 1; parts <= 100; parts += 1) {
                const step = end / parts;
                const inclusive = createRange({ end, step, inclusive: true });

                expect(createRange({ end, step })).toHaveLength(parts);
                expect(inclusive).toHaveLength(parts + 1);
                expect(inclusive[parts]).toBe(end);
            }
        },
    );

    it("does not include end when step is a fraction such as 1/3", () => {
        expect(createRange({ end: 1, step: 1 / 3 })).toHaveLength(3);
        for (const start of [0, 1, 11_806, 59_030, 1_000_000, 1e9]) {
            for (const parts of [3, 6, 7, 9, 11, 13, 30]) {
                const range = { start, end: start + 1, step: 1 / parts };
                const values = createRange(range);
                const inclusive = createRange({ ...range, inclusive: true });

                expect(values).toHaveLength(parts);
                expect(values[0]).toBe(start);
                expect(inclusive).toHaveLength(parts + 1);
                expect(inclusive[parts]).toBe(start + 1);
            }
        }
        expect(createRange({ end: 0.7, step: 0.7 / 3 })).toHaveLength(3);
        expect(createRange({ end: 1e12 + 0.5, step: 1e12 })).toEqual([0, 1e12]);
        expect(
            createRange({ start: 1000, end: 1001, step: 1 / 3 }),
        ).toHaveLength(3);
        expect(createRange({ start: 1, end: 0, step: -1 / 7 })).toHaveLength(7);
    });

    it("throws RangeError for more than one million values", () => {
        expect(() => createRange(1_000_001)).toThrow(RangeError);
        expect(() =>
            createRange({ start: 0, end: 1, step: 0.0000001 }),
        ).toThrow(RangeError);
        expect(() =>
            createRange({ start: 0, end: Number.MAX_VALUE, step: 1 }),
        ).toThrow(RangeError);
    });

    it("throws RangeError for a step of 0", () => {
        expect(() => createRange({ end: 3, step: 0 })).toThrow(RangeError);
        expect(() => createRange({ end: 3, step: 0 })).toThrow(
            "createRange: step must be a non-zero number, received 0",
        );
    });

    it.each([false, true])(
        "leaves out an end no step lands on for large whole numbers, inclusive %s",
        (inclusive) => {
            const start = 1_735_689_600_000_000;

            expect(
                createRange({
                    start,
                    end: start + 1001,
                    step: 1000,
                    inclusive,
                }),
            ).toEqual([start, start + 1000]);
        },
    );

    it("gives decimals for an end that is a computed number", () => {
        const range = createRange({ end: 1.1 + 2.2, step: 0.1 });

        expect(range).toHaveLength(33);
        expect(range[3]).toBe(0.3);
        expect(range[6]).toBe(0.6);
        expect(createRange({ end: 0.35, step: 0.1 })).toEqual([
            0, 0.1, 0.2, 0.3,
        ]);
    });

    it.each(["start", "end", "step"])("names %s when it is NaN", (name) => {
        expect(() => createRange({ end: 3, [name]: Number.NaN })).toThrow(
            `createRange: ${name} must be a number, received NaN`,
        );
    });
});
