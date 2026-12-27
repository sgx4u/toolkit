import { describe, expect, it } from "vitest";
import { compareMoney } from "./compare-money.js";

const usd = (amount: number) => ({ amount, currency: "USD" });

describe("compareMoney", () => {
    it("gives -1, 0 or 1", () => {
        expect(compareMoney({ first: usd(1), second: usd(2) })).toEqual(-1);
        expect(compareMoney({ first: usd(2), second: usd(2) })).toEqual(0);
        expect(
            [usd(3), usd(1)].sort((first, second) =>
                compareMoney({ first, second }),
            ),
        ).toEqual([usd(1), usd(3)]);
    });

    it("refuses mixed currencies", () => {
        expect(() =>
            compareMoney({
                first: usd(1),
                second: { amount: 1, currency: "EUR" },
            }),
        ).toThrow("compareMoney: second.currency");
    });
});
