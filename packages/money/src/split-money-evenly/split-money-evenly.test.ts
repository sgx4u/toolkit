import { createSeededRandom } from "@sgx4u/number";
import { describe, expect, it } from "vitest";
import { splitMoneyEvenly } from "./split-money-evenly.js";

const usd = (amount: number) => ({ amount, currency: "USD" });

/** A repeatable random number below `limit`. */
function createRandom(): (limit: number) => number {
    const next = createSeededRandom(1);

    return (limit) => Math.floor(next() * limit);
}

const total = (values: { amount: number }[]) =>
    values.reduce((sum, { amount }) => sum + amount, 0);

describe("splitMoneyEvenly", () => {
    it("puts the larger parts first", () => {
        expect(splitMoneyEvenly({ money: usd(1000), count: 3 })).toEqual([
            usd(334),
            usd(333),
            usd(333),
        ]);
        expect(splitMoneyEvenly({ money: usd(2), count: 4 })).toEqual([
            usd(1),
            usd(1),
            usd(0),
            usd(0),
        ]);
    });

    it("makes parts that add up and differ by at most one", () => {
        const random = createRandom();
        for (let round = 0; round < 1000; round += 1) {
            const amount = random(2_000_000) - 1_000_000;
            const parts = splitMoneyEvenly({
                money: usd(amount),
                count: 1 + random(50),
            });
            const amounts = parts.map((part) => part.amount);

            expect(total(parts)).toBe(amount);
            expect(
                Math.max(...amounts) - Math.min(...amounts),
            ).toBeLessThanOrEqual(1);
        }
    });

    it("makes at most 100000 parts", () => {
        const parts = splitMoneyEvenly({ money: usd(100_001), count: 100_000 });

        expect(parts).toHaveLength(100_000);
        expect(parts.slice(0, 2)).toEqual([usd(2), usd(1)]);
    });

    it("refuses a bad count", () => {
        for (const count of [0, -1, 1.5, Number.NaN, 100_001]) {
            expect(() => splitMoneyEvenly({ money: usd(1), count })).toThrow(
                "splitMoneyEvenly: count must be",
            );
        }
    });
});
