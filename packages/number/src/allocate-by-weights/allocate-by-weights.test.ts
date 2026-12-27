import { describe, expect, it } from "vitest";
import { allocateByWeights } from "./allocate-by-weights.js";

describe("allocateByWeights", () => {
    it("gives leftover units to the largest remainders, earliest index on a tie", () => {
        expect(allocateByWeights({ total: 100, weights: [1, 1, 1] })).toEqual([
            34, 33, 33,
        ]);
        expect(allocateByWeights({ total: 5, weights: [1, 1, 1] })).toEqual([
            2, 2, 1,
        ]);
        expect(allocateByWeights({ total: 5, weights: [1, 2, 3] })).toEqual([
            1, 2, 2,
        ]);
        expect(allocateByWeights({ total: 7, weights: [1, 2, 3] })).toEqual([
            1, 2, 4,
        ]);
    });

    it("splits a negative total as its absolute value and negates each part", () => {
        expect(allocateByWeights({ total: -5, weights: [1, 1, 1] })).toEqual([
            -2, -2, -1,
        ]);
        expect(allocateByWeights({ total: -100, weights: [1, 1, 1] })).toEqual([
            -34, -33, -33,
        ]);
    });

    it("never gives a part of -0", () => {
        expect(allocateByWeights({ total: -5, weights: [0, 1] })).toEqual([
            0, -5,
        ]);
    });

    it("gives 0 to a zero weight", () => {
        expect(allocateByWeights({ total: 100, weights: [1, 0, 1] })).toEqual([
            50, 0, 50,
        ]);
        expect(allocateByWeights({ total: 1, weights: [0, 1, 0] })).toEqual([
            0, 1, 0,
        ]);
    });

    it("returns zeros when the total is 0", () => {
        expect(allocateByWeights({ total: 0, weights: [1, 2, 3] })).toEqual([
            0, 0, 0,
        ]);
        expect(allocateByWeights({ total: 0, weights: [0, 0] })).toEqual([
            0, 0,
        ]);
        expect(allocateByWeights({ total: 0, weights: [] })).toEqual([]);
    });

    it("keeps the parts adding up when weights are 0.1, 0.2 and 0.7", () => {
        expect(
            allocateByWeights({ total: 100, weights: [0.1, 0.2, 0.7] }),
        ).toEqual([10, 20, 70]);
        expect(
            allocateByWeights({ total: 10, weights: [0.1, 0.2, 0.7] }),
        ).toEqual([1, 2, 7]);
    });

    it("splits decimal weights as the whole numbers they stand for", () => {
        expect(allocateByWeights({ total: 10, weights: [0.35, 0.65] })).toEqual(
            [4, 6],
        );
        for (let percent = 0; percent <= 100; percent += 1) {
            for (const total of [1, 10, 50, 995, -1010]) {
                expect(
                    allocateByWeights({
                        total,
                        weights: [percent / 100, (100 - percent) / 100],
                    }),
                ).toEqual(
                    allocateByWeights({
                        total,
                        weights: [percent, 100 - percent],
                    }),
                );
            }
        }
    });

    it("handles weights of very different magnitudes", () => {
        const parts = allocateByWeights({
            total: 100,
            weights: [1e-10, 1, 1e10],
        });
        const subnormal = allocateByWeights({
            total: 3,
            weights: [Number.MIN_VALUE, 1],
        });

        expect(parts.reduce((sum, part) => sum + part, 0)).toBe(100);
        expect(parts[0]).toBe(0);
        expect(parts[2]).toBeGreaterThan(parts[1] as number);
        expect(parts.every((part) => Number.isInteger(part))).toBe(true);
        expect(subnormal.reduce((sum, part) => sum + part, 0)).toBe(3);
        expect(subnormal[0]).toBe(0);
        expect(subnormal[1]).toBe(3);
    });

    it("throws RangeError for a total that is not a safe integer", () => {
        for (const total of [1.5, Number.NaN, Infinity, 2 ** 53]) {
            expect(() => allocateByWeights({ total, weights: [1, 1] })).toThrow(
                new RangeError(
                    `allocateByWeights: total must be a safe integer, received ${total}`,
                ),
            );
        }
    });

    it("throws RangeError for a negative or non-finite weight", () => {
        for (const weight of [-0.1, -1, Infinity, Number.NaN]) {
            expect(() =>
                allocateByWeights({ total: 10, weights: [1, weight] }),
            ).toThrow(
                new RangeError(
                    `allocateByWeights: each weight must be a finite number of at least 0, received ${weight}`,
                ),
            );
        }
    });

    it("throws RangeError when every weight is 0 and the total is not 0", () => {
        expect(() =>
            allocateByWeights({ total: 5, weights: [0, 0, 0] }),
        ).toThrow(
            new RangeError(
                "allocateByWeights: the weights must add up to a number above 0 when total is not 0, received 0",
            ),
        );
    });

    it("throws RangeError for empty weights with a non-zero total", () => {
        expect(() => allocateByWeights({ total: 5, weights: [] })).toThrow(
            new RangeError(
                "allocateByWeights: weights must hold at least one weight when total is not 0, received 0 weights",
            ),
        );
    });

    it("matches a float Hamilton split on ordinary integer weights", () => {
        const cases = [
            { total: 10, weights: [1, 1, 1, 1] },
            { total: 17, weights: [2, 3, 5] },
            { total: 1, weights: [1, 1, 1] },
            { total: 99, weights: [10, 20, 30, 40] },
        ];
        for (const input of cases) {
            expect(allocateByWeights(input)).toEqual(floatHamilton(input));
        }
    });

    it("keeps the sum exact and each part within 1 of its exact share", () => {
        let seed = 1;
        const next = (): number => {
            seed = (seed * 48271) % 2147483647;

            return seed / 2147483647;
        };
        for (let trial = 0; trial < 80; trial += 1) {
            const length = 1 + Math.floor(next() * 8);
            const drawn = Array.from({ length }, () => next() * 10);
            const weights = drawn.every((weight) => weight === 0)
                ? drawn.map((weight, index) => (index === 0 ? 1 : weight))
                : drawn;
            const total = Math.floor(next() * 200) - 50;
            const parts = allocateByWeights({ total, weights });
            const absoluteTotal = Math.abs(total);
            const weightTotal = weights.reduce(
                (sum, weight) => sum + weight,
                0,
            );

            expect(parts.reduce((sum, part) => sum + part, 0)).toBe(total);
            expect(parts).toHaveLength(weights.length);
            for (let index = 0; index < weights.length; index += 1) {
                const share =
                    (absoluteTotal * (weights[index] as number)) / weightTotal;
                expect(
                    Math.abs(Math.abs(parts[index] as number) - share),
                ).toBeLessThan(1);
            }
        }
    });

    it("does not mutate the weights", () => {
        const weights = [1, 2, 3];

        allocateByWeights({ total: 10, weights });

        expect(weights).toEqual([1, 2, 3]);
    });
});

/** Hamilton split in floating point, used only as a slow check on small integers. */
function floatHamilton({
    total,
    weights,
}: {
    total: number;
    weights: readonly number[];
}): number[] {
    const sign = total < 0 ? -1 : 1;
    const absoluteTotal = Math.abs(total);
    const weightTotal = weights.reduce((sum, weight) => sum + weight, 0);
    const shares = weights.map(
        (weight) => (absoluteTotal * weight) / weightTotal,
    );
    const parts = shares.map((share) => Math.floor(share));
    let leftover = absoluteTotal - parts.reduce((sum, part) => sum + part, 0);
    const order = shares
        .map((share, index) => ({
            index,
            remainder: share - (parts[index] as number),
        }))
        .sort(
            (left, right) =>
                right.remainder - left.remainder || left.index - right.index,
        );
    for (const { index } of order) {
        if (leftover === 0) break;
        parts[index] = (parts[index] as number) + 1;
        leftover -= 1;
    }

    return parts.map((part) => sign * part);
}
