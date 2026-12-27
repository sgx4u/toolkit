import { describe, expect, it } from "vitest";
import { divideMoney } from "./divide-money.js";

const usd = (amount: number) => ({ amount, currency: "USD" });

describe("divideMoney", () => {
    it("rounds once", () => {
        expect(divideMoney({ money: usd(1000), divisor: 3 })).toEqual(usd(333));
        expect(divideMoney({ money: usd(1000), divisor: "-3" })).toEqual(
            usd(-333),
        );
        expect(
            divideMoney({ money: usd(5), divisor: 2, mode: "halfEven" }),
        ).toEqual(usd(2));
        expect(divideMoney({ money: usd(1), divisor: "0.3" })).toEqual(usd(3));
    });

    it("refuses 0", () => {
        expect(() => divideMoney({ money: usd(1), divisor: 0 })).toThrow(
            "divideMoney: divisor must be a finite number other than 0",
        );
    });
});
