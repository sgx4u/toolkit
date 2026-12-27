import { describe, expect, it } from "vitest";
import { addTax } from "./add-tax.js";

const usd = (amount: number) => ({ amount, currency: "USD" });

describe("addTax", () => {
    it("rounds the tax once", () => {
        expect(addTax({ net: usd(999), rate: 19 })).toEqual({
            net: usd(999),
            tax: usd(190),
            gross: usd(1189),
        });
        expect(addTax({ net: usd(50), rate: 5 }).tax).toEqual(usd(3));
        expect(addTax({ net: usd(50), rate: 5, mode: "halfEven" }).tax).toEqual(
            usd(2),
        );
        expect(addTax({ net: usd(-999), rate: 19 }).gross).toEqual(usd(-1189));
        expect(addTax({ net: usd(100), rate: 0 }).gross).toEqual(usd(100));
    });

    it("refuses a bad rate", () => {
        for (const rate of [-1, Number.NaN, Infinity]) {
            expect(() => addTax({ net: usd(1), rate })).toThrow(
                "addTax: rate must be",
            );
        }
    });
});
