import { createSeededRandom } from "@sgx4u/number";
import { describe, expect, it } from "vitest";
import { calculateTieredAmount } from "./calculate-tiered-amount.js";

const usd = (amount: number) => ({ amount, currency: "USD" });

const tiers = [
    { upTo: 1000, unitPrice: "0.5" },
    { upTo: 5000, unitPrice: "0.25", flatFee: 100 },
    { unitPrice: "0.1" },
];

/** A repeatable random number below `limit`. */
function createRandom(): (limit: number) => number {
    const next = createSeededRandom(7);

    return (limit) => Math.floor(next() * limit);
}

describe("calculateTieredAmount", () => {
    it("reports a part of a decimal quantity as a decimal", () => {
        const { tiers } = calculateTieredAmount({
            quantity: 1.6,
            currency: "USD",
            tierMode: "graduated",
            tiers: [{ upTo: 1, unitPrice: 2 }, { unitPrice: 3 }],
        });

        expect(tiers.map(({ quantity }) => quantity)).toEqual([1, 0.6]);
    });

    it("prices each unit by its tier when graduated", () => {
        expect(
            calculateTieredAmount({
                quantity: 1500,
                currency: "usd",
                tierMode: "graduated",
                tiers,
            }),
        ).toEqual({
            total: usd(725),
            tiers: [
                { tier: 0, quantity: 1000, amount: usd(500) },
                { tier: 1, quantity: 500, amount: usd(225) },
            ],
        });
        expect(
            calculateTieredAmount({
                quantity: 1000,
                currency: "USD",
                tierMode: "graduated",
                tiers,
            }).total,
        ).toEqual(usd(500));
        expect(
            calculateTieredAmount({
                quantity: 6000,
                currency: "USD",
                tierMode: "graduated",
                tiers,
            }).total,
        ).toEqual(usd(1700));
    });

    it("prices all units by one tier in volume mode", () => {
        expect(
            calculateTieredAmount({
                quantity: 1001,
                currency: "USD",
                tierMode: "volume",
                tiers,
            }),
        ).toEqual({
            total: usd(350),
            tiers: [{ tier: 1, quantity: 1001, amount: usd(350) }],
        });
        expect(
            calculateTieredAmount({
                quantity: 1000,
                currency: "USD",
                tierMode: "volume",
                tiers,
            }).total,
        ).toEqual(usd(500));
    });

    it("gives nothing for a quantity of 0", () => {
        expect(
            calculateTieredAmount({
                quantity: 0,
                currency: "USD",
                tierMode: "volume",
                tiers,
            }),
        ).toEqual({ total: usd(0), tiers: [] });
    });

    it("rounds the exact total once, so the tiers add up", () => {
        const result = calculateTieredAmount({
            quantity: 3,
            currency: "USD",
            tierMode: "graduated",
            tiers: [
                { upTo: 1, unitPrice: "0.4" },
                { upTo: 2, unitPrice: "0.4" },
                { unitPrice: "0.4" },
            ],
        });

        expect(result.total).toEqual(usd(1));
        expect(result.tiers.map((tier) => tier.amount.amount)).toEqual([
            0, 1, 0,
        ]);
    });

    it("rounds the total with the mode given", () => {
        const price = {
            quantity: 15,
            currency: "USD",
            tierMode: "graduated",
            tiers: [{ unitPrice: "0.1" }],
        } as const;

        expect(calculateTieredAmount(price).total).toEqual(usd(2));
        expect(
            calculateTieredAmount({ ...price, mode: "floor" }).total,
        ).toEqual(usd(1));
    });

    it("refuses bad tiers and quantities", () => {
        for (const bad of [
            [],
            [{ unitPrice: 1 }, { unitPrice: 1 }],
            [
                { upTo: 5, unitPrice: 1 },
                { upTo: 5, unitPrice: 1 },
            ],
            [{ upTo: 0, unitPrice: 1 }],
            [{ upTo: 1, unitPrice: 1 }],
            [{ unitPrice: -1 }],
        ]) {
            expect(() =>
                calculateTieredAmount({
                    quantity: 2,
                    currency: "USD",
                    tierMode: "graduated",
                    tiers: bad,
                }),
            ).toThrow(RangeError);
        }
        expect(() =>
            calculateTieredAmount({
                quantity: -1,
                currency: "USD",
                tierMode: "volume",
                tiers,
            }),
        ).toThrow("quantity must be");
        expect(() =>
            calculateTieredAmount({
                quantity: 0,
                currency: "USD",
                tierMode: "volume",
                tiers: [],
            }),
        ).toThrow("tiers must be a list of 1 to 1000");
        expect(() =>
            calculateTieredAmount({
                quantity: 1,
                currency: "$",
                tierMode: "volume",
                tiers,
            }),
        ).toThrow("currency must be");
        expect(() =>
            calculateTieredAmount({
                quantity: 1,
                currency: "USD",
                tierMode: "volume",
                tiers: [{ unitPrice: 1, flatFee: -1 }],
            }),
        ).toThrow("flatFee must be");
    });

    it("refuses a bad price of a tier it does not use", () => {
        for (const [quantity, unitPrice] of [
            [1, -1],
            [0, "abc"],
        ] as const) {
            expect(() =>
                calculateTieredAmount({
                    quantity,
                    currency: "USD",
                    tierMode: "graduated",
                    tiers: [{ upTo: 5, unitPrice: 1 }, { unitPrice }],
                }),
            ).toThrow("unitPrice must be");
        }
    });

    it("takes at most 1000 tiers", () => {
        const price = (count: number) =>
            calculateTieredAmount({
                quantity: count,
                currency: "USD",
                tierMode: "graduated",
                tiers: Array.from({ length: count }, (_, index) => ({
                    upTo: index + 1,
                    unitPrice: 1,
                })),
            });

        expect(price(1000).total).toEqual(usd(1000));
        expect(() => price(1001)).toThrow("1 to 1000 tiers");
    });

    it("has tiers that add up to the total for random quantities", () => {
        const random = createRandom();
        for (let round = 0; round < 1000; round += 1) {
            const result = calculateTieredAmount({
                quantity: random(100_000) / 8,
                currency: "USD",
                tierMode: "graduated",
                tiers,
            });
            let sum = 0;
            for (const tier of result.tiers) sum += tier.amount.amount;

            expect(sum).toBe(result.total.amount);
        }
    });
});
