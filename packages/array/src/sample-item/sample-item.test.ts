import { describe, expect, it } from "vitest";
import { sampleItem } from "./sample-item.js";

describe("sampleItem", () => {
    it("returns undefined for an empty array or a non-array", () => {
        expect(sampleItem([])).toBeUndefined();
        expect(sampleItem({ array: [] })).toBeUndefined();
        expect(sampleItem(undefined as never)).toBeUndefined();
        expect(sampleItem(null as never)).toBeUndefined();
        expect(sampleItem({ array: "no" } as never)).toBeUndefined();
    });

    it("returns the only item", () => {
        expect(sampleItem([7])).toBe(7);
        expect(sampleItem({ array: ["a"], seed: 1 })).toBe("a");
    });

    it("does not mutate a frozen array", () => {
        const values = Object.freeze([1, 2, 3, 4]);
        const item = sampleItem({ array: values, seed: 3 });
        expect(values).toEqual([1, 2, 3, 4]);
        expect(values).toContain(item);
    });

    it("repeats the same item for the same seed", () => {
        const values = [1, 2, 3, 4, 5];
        expect(sampleItem({ array: values, seed: 8 })).toBe(
            sampleItem({ array: values, seed: 8 }),
        );
    });

    it("reads a sparse hole as undefined and can draw it", () => {
        const values: number[] = [];
        values[0] = 1;
        values[2] = 3;
        expect(
            sampleItem({
                array: values,
                random: () => 0.5,
            }),
        ).toBeUndefined();
        expect(1 in values).toBe(false);
    });

    it("throws when seed or random is unusable", () => {
        expect(() => sampleItem({ array: [1], seed: Number.NaN })).toThrow(
            RangeError,
        );
        expect(() => sampleItem({ array: [1, 2], random: () => 2 })).toThrow(
            RangeError,
        );
    });

    it("spreads seeded picks over every item for small seeds", () => {
        const values = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
        const counts = Array.from({ length: 10 }, () => 0);
        for (let seed = 1; seed <= 1000; seed += 1) {
            const picked = sampleItem({ array: values, seed }) as number;
            counts[picked] = (counts[picked] ?? 0) + 1;
        }
        for (const count of counts) {
            expect(count).toBeGreaterThan(60);
            expect(count).toBeLessThan(140);
        }
    });

    it("rejects a random that returns NaN", () => {
        expect(() =>
            sampleItem({ array: [1, 2], random: () => Number.NaN }),
        ).toThrow(RangeError);
    });

    it("checks seed and random even for an empty array, as its siblings do", () => {
        expect(() => sampleItem({ array: [], seed: "x" as never })).toThrow(
            TypeError,
        );
        expect(() => sampleItem({ array: [], random: 5 as never })).toThrow(
            TypeError,
        );
    });
});

describe("sampleItem option order", () => {
    it.each([
        {
            options: { seed: "1" },
            error: new TypeError(
                'sampleItem: expected "seed" to be a finite number, but received "1".',
            ),
        },
        {
            options: { seed: Infinity },
            error: new RangeError(
                'sampleItem: expected "seed" to be a finite number, but received Infinity.',
            ),
        },
        {
            options: { random: 1 },
            error: new TypeError(
                'sampleItem: expected "random" to be a function, but received 1.',
            ),
        },
    ])(
        "throws for $options before the array is checked",
        ({ options, error }) => {
            expect(() =>
                sampleItem({ array: "not an array", ...options } as never),
            ).toThrow(error);
        },
    );
});
