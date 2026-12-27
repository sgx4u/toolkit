import { describe, expect, it } from "vitest";
import { multiplyMoney } from "./multiply-money.js";

const usd = (amount: number) => ({ amount, currency: "USD" });

describe("multiplyMoney", () => {
    it("rounds the exact product once", () => {
        expect(multiplyMoney({ money: usd(100), factor: "1.005" })).toEqual(
            usd(101),
        );
        expect(multiplyMoney({ money: usd(100), factor: 1.005 })).toEqual(
            usd(101),
        );
        expect(multiplyMoney({ money: usd(-5), factor: 0.5 })).toEqual(usd(-3));
        expect(
            multiplyMoney({ money: usd(5), factor: 0.5, mode: "halfEven" }),
        ).toEqual(usd(2));
        expect(multiplyMoney({ money: usd(10), factor: 1e-7 })).toEqual(usd(0));
        expect(
            multiplyMoney({ money: usd(10), factor: 0, mode: "floor" })
                .currency,
        ).toEqual("USD");
    });

    it("is exact for large amounts", () => {
        expect(
            multiplyMoney({
                money: usd(9007199254740),
                factor: "1.000000000001",
                mode: "ceil",
            }),
        ).toEqual(usd(9007199254750));
    });

    it("follows each rounding mode on both signs", () => {
        const rounded = (
            ["halfExpand", "halfEven", "ceil", "floor", "trunc"] as const
        ).map((mode) =>
            [5, -5, 7, -7].map(
                (amount) =>
                    multiplyMoney({ money: usd(amount), factor: "0.5", mode })
                        .amount,
            ),
        );

        expect(rounded).toEqual([
            [3, -3, 4, -4],
            [2, -2, 4, -4],
            [3, -2, 4, -3],
            [2, -3, 3, -4],
            [2, -2, 3, -3],
        ]);
    });

    it("refuses a bad factor", () => {
        expect(() =>
            multiplyMoney({ money: usd(1), factor: Number.NaN }),
        ).toThrow(
            "multiplyMoney: factor must be a finite number, received NaN",
        );
    });
});
