import { describe, expect, it } from "vitest";
import { sampleWeighted } from "./sample-weighted.js";

const array = ["a", "b", "c", "d"];
const weights: Record<string, number> = { a: 1, b: 3, c: 0, d: 6 };

/** Reads the weight of an item. */
const weight = (item: string): number => weights[item] as number;

/** Returns the given numbers one by one as a scripted random source. */
function scripted(values: number[]): () => number {
    let next = 0;

    return () => values[next++] as number;
}

/** Counts how often each of `a` to `d` appears in the draws. */
function tally(draws: string[]): Record<string, number> {
    const counts: Record<string, number> = { a: 0, b: 0, c: 0, d: 0 };
    for (const draw of draws) counts[draw] = (counts[draw] as number) + 1;

    return counts;
}

describe("sampleWeighted", () => {
    it("gives exact results for a fixed seed", () => {
        expect(sampleWeighted({ array, weight, seed: 1 })).toEqual(["d"]);
        expect(sampleWeighted({ array, weight, count: 3, seed: 1 })).toEqual([
            "d",
            "a",
            "b",
        ]);
        expect(
            sampleWeighted({
                array,
                weight,
                count: 5,
                replacement: true,
                seed: 1,
            }),
        ).toEqual(["d", "d", "d", "b", "d"]);
    });

    it("draws one item by default", () => {
        expect(sampleWeighted({ array, weight, seed: 4 })).toHaveLength(1);
    });

    it("lets the seed win over random", () => {
        expect(
            sampleWeighted({ array, weight, seed: 1, random: () => 0 }),
        ).toEqual(["d"]);
    });

    it("reads a weight from a property key", () => {
        const items = [
            { name: "x", weight: 0 },
            { name: "y", weight: 2 },
        ];

        expect(sampleWeighted({ array: items, weight: "weight" })).toEqual([
            { name: "y", weight: 2 },
        ]);
    });

    it("passes the index and the array to a weight function", () => {
        const seen: [number, readonly string[]][] = [];
        sampleWeighted({
            array: ["a", "b"],
            weight: (_item, index, source) => {
                seen.push([index, source]);

                return 1;
            },
        });

        expect(seen).toEqual([
            [0, ["a", "b"]],
            [1, ["a", "b"]],
        ]);
    });

    describe("with replacement", () => {
        it("picks the item whose running total passes the scripted target", () => {
            const pick = (value: number): string[] =>
                sampleWeighted({
                    array: ["a", "b"],
                    weight: (item) => (item === "a" ? 1 : 3),
                    replacement: true,
                    random: () => value,
                });

            expect(pick(0)).toEqual(["a"]);
            expect(pick(0.24)).toEqual(["a"]);
            expect(pick(0.25)).toEqual(["b"]);
            expect(pick(0.999)).toEqual(["b"]);
        });

        it("skips zero weights, first and last included", () => {
            const zeroEnds = ["x", "a", "y", "b", "z"];
            const zeroWeight = (item: string): number =>
                item === "a" || item === "b" ? 1 : 0;
            const draws = sampleWeighted({
                array: zeroEnds,
                weight: zeroWeight,
                count: 200,
                replacement: true,
                seed: 3,
            });

            expect(new Set(draws)).toEqual(new Set(["a", "b"]));
            expect(
                sampleWeighted({
                    array: zeroEnds,
                    weight: zeroWeight,
                    replacement: true,
                    random: () => 0.999,
                }),
            ).toEqual(["b"]);
        });

        it("can repeat an item and can draw more than the array length", () => {
            const draws = sampleWeighted({
                array: ["only"],
                weight: () => 1,
                count: 3,
                replacement: true,
            });

            expect(draws).toEqual(["only", "only", "only"]);
        });

        it("draws in proportion to the weights", () => {
            const counts = tally(
                sampleWeighted({
                    array,
                    weight,
                    count: 10_000,
                    replacement: true,
                    seed: 11,
                }),
            );

            expect(counts.c).toBe(0);
            expect(counts.a).toBeGreaterThan(800);
            expect(counts.a).toBeLessThan(1200);
            expect(counts.b).toBeGreaterThan(2700);
            expect(counts.b).toBeLessThan(3300);
            expect(counts.d).toBeGreaterThan(5700);
            expect(counts.d).toBeLessThan(6300);
        });

        it("accepts a count at the limit and rejects one past it", () => {
            expect(
                sampleWeighted({
                    array: ["a"],
                    weight: () => 1,
                    count: 1_000_000,
                    replacement: true,
                }),
            ).toHaveLength(1_000_000);
            expect(() =>
                sampleWeighted({
                    array: ["a"],
                    weight: () => 1,
                    count: 1_000_001,
                    replacement: true,
                }),
            ).toThrow(RangeError);
        });
    });

    describe("without replacement", () => {
        it("orders by the scripted keys and keeps items distinct", () => {
            expect(
                sampleWeighted({
                    array: ["a", "b"],
                    weight: (item) => (item === "a" ? 1 : 3),
                    count: 2,
                    random: scripted([0.5, 0.5]),
                }),
            ).toEqual(["b", "a"]);
        });

        it("never draws a zero weight and returns distinct items", () => {
            for (let seed = 0; seed < 50; seed += 1) {
                const draws = sampleWeighted({ array, weight, count: 3, seed });

                expect(new Set(draws).size).toBe(3);
                expect(draws).not.toContain("c");
            }
        });

        it("returns every positive-weight item when count is that many", () => {
            expect(
                [
                    ...sampleWeighted({ array, weight, count: 3, seed: 2 }),
                ].sort(),
            ).toEqual(["a", "b", "d"]);
        });

        it("draws the first item in proportion to the weights", () => {
            const counts = tally(
                Array.from(
                    { length: 5000 },
                    (_, seed) => sampleWeighted({ array, weight, seed })[0],
                ) as string[],
            );

            expect(counts.c).toBe(0);
            expect(counts.d).toBeGreaterThan(2800);
            expect(counts.d).toBeLessThan(3200);
            expect(counts.a).toBeGreaterThan(400);
            expect(counts.a).toBeLessThan(600);
        });

        it("orders items with a key of minus infinity without failing", () => {
            const draws = sampleWeighted({
                array: ["a", "b", "c"],
                weight: () => 1,
                count: 3,
                random: () => 0,
            });

            expect(draws).toEqual(["a", "b", "c"]);
        });

        it("throws RangeError when count is above the positive weights", () => {
            expect(() => sampleWeighted({ array, weight, count: 4 })).toThrow(
                new RangeError(
                    "sampleWeighted: count must be at most the number of items with a positive weight (3), received 4",
                ),
            );
        });
    });

    it("returns an empty array for count 0", () => {
        expect(sampleWeighted({ array, weight, count: 0 })).toEqual([]);
    });

    it("does not mutate the input and returns a new array", () => {
        const input = ["a", "b"];
        const result = sampleWeighted({
            array: input,
            weight: () => 1,
            count: 2,
            seed: 1,
        });

        expect(input).toEqual(["a", "b"]);
        expect(result).not.toBe(input);
    });

    it.each([-1, 1.5])("throws RangeError for count %s", (count) => {
        expect(() => sampleWeighted({ array, weight, count })).toThrow(
            new RangeError(
                `sampleWeighted: count must be a non-negative integer, received ${count}`,
            ),
        );
    });

    it("throws RangeError for a negative weight", () => {
        expect(() =>
            sampleWeighted({ array: ["a", "b"], weight: () => -1 }),
        ).toThrow(
            new RangeError(
                "sampleWeighted: each weight must be at least 0, received -1",
            ),
        );
    });

    it("throws RangeError when every weight is 0 or the array is empty", () => {
        const expected = new RangeError(
            "sampleWeighted: the weights must add up to a finite number above 0, received 0",
        );

        expect(() =>
            sampleWeighted({ array: ["a", "b"], weight: () => 0 }),
        ).toThrow(expected);
        expect(() => sampleWeighted({ array: [], weight: () => 1 })).toThrow(
            expected,
        );
    });
});
