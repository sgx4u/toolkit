import { createSeededRandom } from "@sgx4u/number";
import { describe, expect, it } from "vitest";
import { allocateMoney } from "./allocate-money.js";

const usd = (amount: number) => ({ amount, currency: "USD" });

/** A repeatable random number below `limit`. */
function createRandom(): (limit: number) => number {
    const next = createSeededRandom(1);

    return (limit) => Math.floor(next() * limit);
}

const total = (values: { amount: number }[]) =>
    values.reduce((sum, { amount }) => sum + amount, 0);

describe("allocateMoney", () => {
    it("gives the units left over to the largest fractions", () => {
        expect(allocateMoney({ money: usd(10), ratios: [1, 99] })).toEqual([
            usd(0),
            usd(10),
        ]);
        expect(allocateMoney({ money: usd(100), ratios: [1, 1, 1] })).toEqual([
            usd(34),
            usd(33),
            usd(33),
        ]);
        expect(
            allocateMoney({ money: usd(-100), ratios: [1, 0, 1, 1] }),
        ).toEqual([usd(-34), usd(0), usd(-33), usd(-33)]);
    });

    it("makes parts that add up to the total for random inputs", () => {
        const random = createRandom();
        for (let round = 0; round < 2000; round += 1) {
            const amount = random(2_000_000) - 1_000_000;
            const ratios = Array.from(
                { length: 1 + random(8) },
                () => random(100) / 4,
            );
            ratios[0]! += 1;

            expect(total(allocateMoney({ money: usd(amount), ratios }))).toBe(
                amount,
            );
        }
    });

    it("weighs decimal ratios as they are written", () => {
        const split = (amount: number, ratios: number[]) =>
            allocateMoney({ money: usd(amount), ratios }).map(
                (part) => part.amount,
            );
        expect(split(10, [0.35, 0.65])).toEqual([4, 6]);
        expect(split(10, [0.15, 0.85])).toEqual([2, 8]);
        expect(split(1000, [33.35, 66.65])).toEqual([334, 666]);
        expect(split(261, [1.2, 2.9, 1.7])).toEqual([54, 131, 76]);
        expect(split(100, [1 / 3, 2 / 3])).toEqual([33, 67]);
        expect(split(100, [5e-324, 5e-324])).toEqual([50, 50]);
        expect(split(100, [1e200, 1e-120])).toEqual([100, 0]);
    });

    it("gives the same parts for ratios in the same proportion", () => {
        const random = createRandom();
        for (let round = 0; round < 5000; round += 1) {
            const units = Array.from(
                { length: 2 + random(5) },
                () => 1 + random(40),
            );
            const amount = random(2000) - 1000;
            const divisor = 10 ** (1 + random(8));
            const factor = 1 + random(1000);
            const parts = allocateMoney({ money: usd(amount), ratios: units });

            for (const ratios of [
                units.map((unit) => unit / divisor),
                units.map((unit) => (unit * factor) / divisor),
            ]) {
                expect(
                    allocateMoney({ money: usd(amount), ratios }),
                    `${amount} by ${ratios.join(", ")}`,
                ).toEqual(parts);
            }
        }
    });

    it("refuses bad ratios", () => {
        for (const ratios of [[], [0, 0], [-1, 2], [Number.NaN], [Infinity]]) {
            expect(() => allocateMoney({ money: usd(1), ratios })).toThrow(
                "allocateMoney: ratios must be",
            );
        }
    });
});
