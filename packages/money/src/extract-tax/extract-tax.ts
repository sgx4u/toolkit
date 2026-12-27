import type { MoneyType } from "../types/money.type.js";
import type { ExtractTaxArgumentsType } from "./extract-tax.type.js";
import { assertMoney } from "../utils/money.util.js";
import { getTaxBreakdown } from "../utils/tax.util.js";

/**
 * Takes the tax out of a price that includes it.
 *
 * The tax is `gross * rate / (100 + rate)`, rounded once, and the net price is
 * the rest, so the two add up to the gross.
 *
 * @throws {@link RangeError} When `gross` is not money, `rate` is negative or
 * not finite, or the result is outside the safe integer range.
 * @example
 * extractTax({ gross: { amount: 11800, currency: "INR" }, rate: 18 }) // { net: { amount: 10000, currency: "INR" }, tax: { amount: 1800, currency: "INR" }, gross: { amount: 11800, currency: "INR" } }
 * @see {@link addTax}
 * @see {@link extractTaxes} Several taxes at once.
 */
export function extractTax({
    gross,
    rate,
    mode = "halfExpand",
}: ExtractTaxArgumentsType): {
    net: MoneyType;
    tax: MoneyType;
    gross: MoneyType;
} {
    assertMoney(gross, "extractTax", "gross");
    const result = getTaxBreakdown({
        money: gross,
        taxes: [{ name: "tax", rate }],
        isIncluded: true,
        mode,
        functionName: "extractTax",
    });

    return { net: result.net, tax: result.tax, gross: result.gross };
}
