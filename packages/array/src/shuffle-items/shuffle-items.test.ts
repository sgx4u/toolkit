import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { shuffleItems } from "./shuffle-items.js";

describe("shuffleItems", () => {
    it("returns an empty array for an empty array", () => {
        expect(shuffleItems([])).toEqual([]);
        expect(shuffleItems({ array: [] })).toEqual([]);
    });

    it("returns undefined when the input is not an array", () => {
        expect(shuffleItems(undefined as never)).toBeUndefined();
        expect(shuffleItems(null as never)).toBeUndefined();
        expect(shuffleItems("no" as never)).toBeUndefined();
        expect(shuffleItems({ array: "no" } as never)).toBeUndefined();
    });

    it("does not mutate a frozen array and returns a new array", () => {
        const values = Object.freeze([1, 2, 3, 4]);
        const shuffled = shuffleItems(values);
        expect(shuffled).not.toBe(values);
        expect(values).toEqual([1, 2, 3, 4]);
        expect(shuffled).toHaveLength(4);
    });

    it("treats a sparse hole as undefined", () => {
        const values: number[] = [];
        values[0] = 1;
        values[2] = 3;
        const shuffled = shuffleItems({ array: values, seed: 2 });
        expect(shuffled).toHaveLength(3);
        expect(shuffled?.filter((item) => item === undefined)).toHaveLength(1);
        expect(shuffled?.filter((item) => item === 1)).toHaveLength(1);
        expect(shuffled?.filter((item) => item === 3)).toHaveLength(1);
        expect(1 in (values as number[])).toBe(false);
    });

    it("repeats the same permutation for the same seed", () => {
        const values = [1, 2, 3, 4, 5, 6];
        const first = shuffleItems({ array: values, seed: 11 });
        const second = shuffleItems({ array: values, seed: 11 });
        expect(second).toEqual(first);
        expect(first).not.toEqual(values);
    });

    it("uses a finite seed instead of random", () => {
        const values = [1, 2, 3, 4];
        const seeded = shuffleItems({
            array: values,
            seed: 4,
            random: () => 0,
        });
        expect(seeded).toEqual(shuffleItems({ array: values, seed: 4 }));
    });

    it("throws when seed or random is unusable", () => {
        expect(() =>
            shuffleItems({ array: [1], seed: Number.POSITIVE_INFINITY }),
        ).toThrow(RangeError);
        expect(() =>
            shuffleItems({ array: [1], random: "no" as never }),
        ).toThrow(TypeError);
        expect(() =>
            shuffleItems({
                array: [1, 2],
                random: () => 1,
            }),
        ).toThrow(RangeError);
    });

    it("is a permutation and does not change the input", () => {
        fc.assert(
            fc.property(
                fc.array(fc.integer()),
                fc.integer(),
                (values, seed) => {
                    const original = values.slice();
                    const first = shuffleItems({ array: values, seed });
                    const second = shuffleItems({ array: values, seed });
                    expect(second).toEqual(first);
                    expect(values).toEqual(values.slice());
                    expect(values).toEqual(original);
                    expect(
                        [...(first ?? [])].sort((left, right) => left - right),
                    ).toEqual([...values].sort((left, right) => left - right));
                },
            ),
        );
    });

    it("gives different orders for seeds that differ only in sign, fraction or high bits", () => {
        const values = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
        const order = (seed: number): string =>
            shuffleItems({ array: values, seed })?.join(",") ?? "";
        for (const [left, right] of [
            [1.5, 2_147_483_649],
            [-1, 4_294_967_295],
            [0, 2 ** 32],
            [0.5, -0.5],
            [1e300, 0],
        ] as const) {
            expect(order(left)).not.toBe(order(right));
        }
    });

    it("does not leave the first item last for every small seed", () => {
        const values = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
        const lastItems = new Set<number | undefined>();
        for (let seed = 1; seed <= 100; seed += 1) {
            lastItems.add(shuffleItems({ array: values, seed })?.at(-1));
        }
        expect(lastItems.size).toBe(10);
    });

    it("rejects a random that returns NaN", () => {
        expect(() =>
            shuffleItems({ array: [1, 2, 3], random: () => Number.NaN }),
        ).toThrow(
            'shuffleItems: expected "random" to be a function that returns a number in [0, 1), but received NaN.',
        );
    });

    it("rejects a seed that is not a number with TypeError", () => {
        expect(() =>
            shuffleItems({ array: [1, 2], seed: "5" as never }),
        ).toThrow(TypeError);
        expect(() => shuffleItems({ array: [1, 2], seed: Number.NaN })).toThrow(
            RangeError,
        );
    });
});

describe("shuffleItems option order", () => {
    it.each([
        {
            options: { seed: "1" },
            error: new TypeError(
                'shuffleItems: expected "seed" to be a finite number, but received "1".',
            ),
        },
        {
            options: { seed: Infinity },
            error: new RangeError(
                'shuffleItems: expected "seed" to be a finite number, but received Infinity.',
            ),
        },
        {
            options: { random: 1 },
            error: new TypeError(
                'shuffleItems: expected "random" to be a function, but received 1.',
            ),
        },
    ])(
        "throws for $options before the array is checked",
        ({ options, error }) => {
            expect(() =>
                shuffleItems({ array: "not an array", ...options } as never),
            ).toThrow(error);
        },
    );
});

describe("shuffleItems uniformity", () => {
    it("draws all 24 orders of 4 items evenly over a fixed seed range", () => {
        const counts = new Map<string, number>();
        const runs = 12_000;
        for (let seed = 1; seed <= runs; seed += 1) {
            const order = shuffleItems({ array: [0, 1, 2, 3], seed }).join("");
            counts.set(order, (counts.get(order) ?? 0) + 1);
        }

        const expected = runs / 24;
        let chiSquare = 0;
        for (const count of counts.values()) {
            chiSquare += (count - expected) ** 2 / expected;
        }

        expect(counts.size).toBe(24);
        // 23 degrees of freedom: the p = 0.001 critical value is 49.7. These
        // seeds give about 19.8, and 100 leaves room so the test never flakes.
        expect(chiSquare).toBeLessThan(100);
    });
});
