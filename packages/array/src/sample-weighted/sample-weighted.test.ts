import { describe, expect, it } from "vitest";
import { sampleWeighted } from "./sample-weighted.js";

describe("sampleWeighted", () => {
    it("returns undefined when every weight is 0", () => {
        expect(
            sampleWeighted({
                array: [1, 2, 3],
                weight: () => 0,
            }),
        ).toBeUndefined();
        expect(
            sampleWeighted({
                array: [],
                weight: () => 1,
            }),
        ).toBeUndefined();
    });

    it("returns undefined when array is not an array", () => {
        expect(
            sampleWeighted({ array: "no", weight: () => 1 } as never),
        ).toBeUndefined();
        expect(sampleWeighted(undefined as never)).toBeUndefined();
    });

    it("throws when a weight is negative", () => {
        expect(() =>
            sampleWeighted({
                array: [1, 2],
                weight: (item: number) => (item === 1 ? 1 : -2),
            }),
        ).toThrow(RangeError);
        expect(() =>
            sampleWeighted({
                array: [1],
                weight: () => -2,
            }),
        ).toThrow(
            'sampleWeighted: expected "weight" to return a finite number greater than or equal to 0, but received -2.',
        );
    });

    it("throws when a weight is not finite", () => {
        expect(() =>
            sampleWeighted({
                array: [1],
                weight: () => Number.POSITIVE_INFINITY,
            }),
        ).toThrow(RangeError);
    });

    it("returns an empty array when count is 0", () => {
        expect(
            sampleWeighted({
                array: [1, 2],
                weight: () => 1,
                count: 0,
            }),
        ).toEqual([]);
        expect(
            sampleWeighted({
                array: [1],
                weight: () => 0,
                count: 0,
            }),
        ).toEqual([]);
    });

    it("draws without replacement in proportion to the weight", () => {
        const values = Object.freeze(["a", "b", "c"]);
        const sequence = [0, 0.9];
        let cursor = 0;
        const sample = sampleWeighted({
            array: values,
            weight: (item: string) => (item === "b" ? 0 : 1),
            count: 2,
            random: () => {
                const value = sequence[cursor] ?? 0;
                cursor += 1;
                return value;
            },
        });
        expect(sample).toEqual(["a", "c"]);
        expect(sample).not.toBe(values);
        expect(values).toEqual(["a", "b", "c"]);
    });

    it("keeps weights when replacement is true", () => {
        const sample = sampleWeighted({
            array: ["a", "b"],
            weight: (item: string) => (item === "a" ? 1 : 0),
            count: 3,
            replacement: true,
            random: () => 0,
        });
        expect(sample).toEqual(["a", "a", "a"]);
    });

    it("throws when count exceeds the positive weights", () => {
        expect(() =>
            sampleWeighted({
                array: ["a", "b", "c"],
                weight: (item: string) => (item === "b" ? 0 : 1),
                count: 3,
            }),
        ).toThrow(RangeError);
        expect(() =>
            sampleWeighted({
                array: ["a", "b", "c"],
                weight: (item: string) => (item === "b" ? 0 : 1),
                count: 3,
            }),
        ).toThrow(
            'sampleWeighted: expected "count" to be less than or equal to the number of items with a positive weight (2), but received 3.',
        );
    });

    it("reads a weight from a property key", () => {
        const sample = sampleWeighted({
            array: [{ name: "a", mass: 1 }],
            weight: "mass",
            seed: 1,
        });
        expect(sample).toEqual([{ name: "a", mass: 1 }]);
    });

    it("repeats the same draw for the same seed", () => {
        const sampleWeightedArguments = {
            array: ["a", "b", "c"],
            weight: (item: string) => (item === "c" ? 5 : 1),
            count: 2,
            seed: 4,
        };
        expect(sampleWeighted(sampleWeightedArguments)).toEqual(
            sampleWeighted(sampleWeightedArguments),
        );
    });

    it("throws when weight or count is the wrong type", () => {
        expect(() =>
            sampleWeighted({ array: [1], weight: {} as never }),
        ).toThrow(TypeError);
        expect(() =>
            sampleWeighted({ array: [1], weight: () => 1, count: -1 }),
        ).toThrow(RangeError);
    });

    it("treats a sparse hole as undefined", () => {
        const values: number[] = [];
        values[0] = 1;
        values[2] = 3;
        const sample = sampleWeighted({
            array: values,
            weight: () => 1,
            count: 3,
            seed: 1,
        });
        expect(sample).toHaveLength(3);
        expect(sample).toContain(undefined);
    });
});

describe("sampleWeighted edge cases", () => {
    it("throws a type error when replacement is not a boolean", () => {
        expect(() =>
            sampleWeighted({
                array: [1],
                weight: () => 1,
                replacement: "yes" as never,
            }),
        ).toThrow(TypeError);
    });

    it("falls back to the last positive weight when rounding leaves the target at the total", () => {
        expect(
            sampleWeighted({
                array: ["a", "b"],
                weight: (item) => (item === "a" ? Number.MIN_VALUE : 0),
                random: () => 1 - 2 ** -53,
            }),
        ).toEqual(["a"]);
        // The tree path sums 1 + 2 + 1e16 in a different order than the
        // total, so the search walks past the end, or lands on "d", whose
        // weight is 0.
        const drawEnd = (
            weights: Record<string, number>,
        ): string[] | undefined =>
            sampleWeighted({
                array: Object.keys(weights),
                weight: (item) => weights[item] as number,
                random: () => 1 - 2 ** -53,
            });
        expect(drawEnd({ a: 1, b: 2, c: 1e16 })).toEqual(["c"]);
        expect(drawEnd({ a: 1, b: 2, c: 1e16, d: 0 })).toEqual(["c"]);
    });

    it("draws in proportion when the weights add up to more than the largest number", () => {
        const counts = [0, 0];
        for (let seed = 1; seed <= 200; seed += 1) {
            const [picked] =
                sampleWeighted({ array: [0, 1], weight: () => 1e308, seed }) ??
                [];
            counts[picked as number] = (counts[picked as number] ?? 0) + 1;
        }
        expect(counts[0]).toBeGreaterThan(60);
        expect(counts[1]).toBeGreaterThan(60);
    });

    it("still draws a weight that scaling rounds to 0 once the larger ones are drawn", () => {
        const array = ["large", "tiny", "larger"];
        const weights = [Number.MAX_VALUE, Number.MIN_VALUE, Number.MAX_VALUE];
        const drawn = sampleWeighted({
            array,
            weight: (_item, index) => weights[index] as number,
            count: 3,
            seed: 1,
        });
        expect([...(drawn ?? [])].sort()).toEqual(["large", "larger", "tiny"]);
        expect(drawn?.[2]).toBe("tiny");
    });

    it("draws many items without replacement from a large array quickly", () => {
        const array = Array.from({ length: 100_000 }, (_, index) => index);
        const startedAt = performance.now();
        const drawn = sampleWeighted({
            array,
            weight: (item) => item + 1,
            count: 50_000,
            seed: 7,
        });
        // About 15 ms locally and 1.3 s on a busy CI runner; a draw that is
        // quadratic in the array would take far longer than this bound.
        expect(performance.now() - startedAt).toBeLessThan(10_000);
        expect(new Set(drawn).size).toBe(50_000);
    });

    it("keeps small weights fair after a huge weight is drawn", () => {
        const second = { B: 0, C: 0 };
        for (let seed = 0; seed < 400; seed += 1) {
            const drawn = sampleWeighted({
                array: ["A", "B", "C"],
                weight: (item) => (item === "A" ? 1e20 : 1),
                count: 2,
                seed,
            });
            second[drawn?.[1] as "B" | "C"] += 1;
        }
        expect(second.B).toBeGreaterThan(150);
        expect(second.C).toBeGreaterThan(150);
    });

    it("draws every small weight after weights that overflowed the total", () => {
        const seen = new Set<string>();
        for (let seed = 0; seed < 200; seed += 1) {
            const drawn = sampleWeighted({
                array: ["A", "B", "C", "D"],
                weight: (item) => (item === "A" || item === "B" ? 1e308 : 1),
                count: 3,
                seed,
            });
            seen.add(drawn?.[2] as string);
        }
        expect(seen).toEqual(new Set(["C", "D"]));
    });

    it("throws before drawing more than 1,000,000 items with replacement", () => {
        expect(() =>
            sampleWeighted({
                array: [1, 2],
                weight: () => 1,
                count: 1_000_001,
                replacement: true,
            }),
        ).toThrow(
            new RangeError(
                'sampleWeighted: expected "count" to be small enough to build at most 1000000 items, not 1000001, but received 1000001.',
            ),
        );
        expect(() =>
            sampleWeighted({
                array: [1, 2],
                weight: () => 1,
                count: 1_000_001,
            }),
        ).toThrow(/positive weight/);
    });

    it("keeps undefined and weight errors ahead of the replacement limit", () => {
        const huge = { count: 2_000_000, replacement: true };
        expect(
            sampleWeighted({ array: [], weight: () => 1, ...huge }),
        ).toBeUndefined();
        expect(
            sampleWeighted({ array: [1, 2], weight: () => 0, ...huge }),
        ).toBeUndefined();
        expect(() =>
            sampleWeighted({ array: [1], weight: () => -1, ...huge }),
        ).toThrow(/"weight"/);
    });

    it("keeps the odds of subnormal weights", () => {
        const tiny = Number.MIN_VALUE;
        const drawAt = (value: number): string | undefined =>
            sampleWeighted({
                array: ["a", "b"],
                weight: (item) => (item === "a" ? tiny : 2 * tiny),
                random: () => value,
            })?.[0];
        expect(drawAt(0.2)).toBe("a");
        expect(drawAt(0.32)).toBe("a");
        expect(drawAt(0.34)).toBe("b");
        expect(
            sampleWeighted({
                array: ["a", "b", "c"],
                weight: (item) => (item === "a" ? 0 : tiny),
                count: 2,
                random: () => 0.4,
            }),
        ).toEqual(["b", "c"]);
    });

    it("keeps subnormal odds when a rebuild leaves only subnormal weights", () => {
        const tiny = Number.MIN_VALUE;
        const weights: Record<string, number> = {
            big: 1e300,
            x: tiny,
            y: 2 * tiny,
        };
        expect(
            sampleWeighted({
                array: Object.keys(weights),
                weight: (item) => weights[item] as number,
                count: 2,
                random: () => 0.3,
            }),
        ).toEqual(["big", "x"]);
    });
});

describe("sampleWeighted option order", () => {
    it.each([
        {
            options: { weight: true },
            error: new TypeError(
                'sampleWeighted: expected "weight" to be a property key or a function, but received true.',
            ),
        },
        {
            options: { weight: (item: number) => item, count: -1 },
            error: new RangeError(
                'sampleWeighted: expected "count" to be a finite integer greater than or equal to 0, but received -1.',
            ),
        },
        {
            options: { weight: (item: number) => item, replacement: 1 },
            error: new TypeError(
                'sampleWeighted: expected "replacement" to be a boolean, but received 1.',
            ),
        },
        {
            options: { weight: (item: number) => item, seed: "1" },
            error: new TypeError(
                'sampleWeighted: expected "seed" to be a finite number, but received "1".',
            ),
        },
        {
            options: { weight: (item: number) => item, seed: Infinity },
            error: new RangeError(
                'sampleWeighted: expected "seed" to be a finite number, but received Infinity.',
            ),
        },
        {
            options: { weight: (item: number) => item, random: 1 },
            error: new TypeError(
                'sampleWeighted: expected "random" to be a function, but received 1.',
            ),
        },
    ])(
        "throws for $options before the array is checked",
        ({ options, error }) => {
            expect(() =>
                sampleWeighted({ array: "not an array", ...options } as never),
            ).toThrow(error);
        },
    );
});
