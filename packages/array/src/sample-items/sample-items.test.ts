import { describe, expect, it } from "vitest";
import { sampleItems } from "./sample-items.js";

describe("sampleItems", () => {
    it("returns undefined when array is not an array", () => {
        expect(sampleItems(undefined as never)).toBeUndefined();
        expect(sampleItems({ array: "no", count: 1 } as never)).toBeUndefined();
        expect(sampleItems([1, 2, 3] as never)).toBeUndefined();
    });

    it("returns an empty array when count is 0", () => {
        const values = Object.freeze([1, 2, 3]);
        expect(sampleItems({ array: values, count: 0 })).toEqual([]);
        expect(values).toEqual([1, 2, 3]);
    });

    it("returns a new array whose length is count", () => {
        const values = [1, 2, 3, 4, 5, 6];
        const sample = sampleItems({ array: values, count: 3, seed: 5 });
        expect(sample).toHaveLength(3);
        expect(sample).not.toBe(values);
        expect(new Set(sample).size).toBe(3);
        for (const item of sample ?? []) {
            expect(values).toContain(item);
        }
        expect(values).toEqual([1, 2, 3, 4, 5, 6]);
    });

    it("repeats the same sample for the same seed", () => {
        const values = [1, 2, 3, 4, 5];
        expect(sampleItems({ array: values, count: 4, seed: 9 })).toEqual(
            sampleItems({ array: values, count: 4, seed: 9 }),
        );
    });

    it("can return every item when count equals the length", () => {
        const values = [1, 2, 3];
        const sample = sampleItems({
            array: values,
            count: values.length,
            seed: 1,
        });
        expect([...(sample ?? [])].sort((left, right) => left - right)).toEqual(
            [1, 2, 3],
        );
    });

    it("throws when count is greater than the length", () => {
        expect(() => sampleItems({ array: [1, 2], count: 3 })).toThrow(
            RangeError,
        );
        expect(() => sampleItems({ array: [1, 2], count: 3 })).toThrow(
            'sampleItems: expected "count" to be less than or equal to the array length 2, but received 3.',
        );
    });

    it("throws when count is not a non-negative integer", () => {
        expect(() => sampleItems({ array: [1], count: -1 })).toThrow(
            RangeError,
        );
        expect(() => sampleItems({ array: [1], count: 1.5 })).toThrow(
            RangeError,
        );
        expect(() => sampleItems({ array: [1], count: "1" as never })).toThrow(
            TypeError,
        );
    });

    it("treats a sparse hole as undefined", () => {
        const values: number[] = [];
        values[0] = 1;
        values[2] = 3;
        const sample = sampleItems({ array: values, count: 3, seed: 2 });
        expect(sample).toHaveLength(3);
        expect(sample).toContain(undefined);
    });
});

describe("sampleItems with a random source", () => {
    it("uses the supplied random function", () => {
        expect(
            sampleItems({ array: [1, 2, 3], count: 1, random: () => 0 }),
        ).toEqual([1]);
        expect(
            sampleItems({ array: [1, 2, 3], count: 1, random: () => 0.99 }),
        ).toEqual([3]);
    });
});

describe("sampleItems with a seed that maps to state zero", () => {
    it("still produces a repeatable permutation for seed 0", () => {
        const first = sampleItems({
            array: [1, 2, 3, 4, 5],
            count: 5,
            seed: 0,
        });
        const second = sampleItems({
            array: [1, 2, 3, 4, 5],
            count: 5,
            seed: 0,
        });
        expect(first).toEqual(second);
        expect([...(first ?? [])].sort()).toEqual([1, 2, 3, 4, 5]);
        expect(first).not.toEqual([1, 2, 3, 4, 5]);
    });
});

describe("sampleItems option order", () => {
    it.each([
        {
            options: { count: -1 },
            error: new RangeError(
                'sampleItems: expected "count" to be a finite integer greater than or equal to 0, but received -1.',
            ),
        },
        {
            options: { count: 1, seed: "1" },
            error: new TypeError(
                'sampleItems: expected "seed" to be a finite number, but received "1".',
            ),
        },
        {
            options: { count: 1, seed: Infinity },
            error: new RangeError(
                'sampleItems: expected "seed" to be a finite number, but received Infinity.',
            ),
        },
        {
            options: { count: 1, random: 1 },
            error: new TypeError(
                'sampleItems: expected "random" to be a function, but received 1.',
            ),
        },
    ])(
        "throws for $options before the array is checked",
        ({ options, error }) => {
            expect(() =>
                sampleItems({ array: "not an array", ...options } as never),
            ).toThrow(error);
        },
    );
});

describe("sampleItems uniformity", () => {
    it("draws all 20 ordered pairs of 5 items evenly over a fixed seed range", () => {
        const counts = new Map<string, number>();
        const runs = 10_000;
        for (let seed = 1; seed <= runs; seed += 1) {
            const pair =
                sampleItems({
                    array: [0, 1, 2, 3, 4],
                    count: 2,
                    seed,
                })?.join("") ?? "";
            counts.set(pair, (counts.get(pair) ?? 0) + 1);
        }

        const expected = runs / 20;
        let chiSquare = 0;
        for (const count of counts.values()) {
            chiSquare += (count - expected) ** 2 / expected;
        }

        expect(counts.size).toBe(20);
        // 19 degrees of freedom: the p = 0.001 critical value is 43.8. These
        // seeds give about 11.2, and 90 leaves room so the test never flakes.
        expect(chiSquare).toBeLessThan(90);
    });
});
