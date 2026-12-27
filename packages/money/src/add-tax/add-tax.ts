import type { MoneyType } from "../types/money.type.js";
import type { AddTaxArgumentsType } from "./add-tax.type.js";
import { assertMoney } from "../utils/money.util.js";
import { getTaxBreakdown } from "../utils/tax.util.js";

/**
 * Adds tax to a net price.
 *
 * The tax is the rate of the net price, rounded once.
 *
 * @throws {@link RangeError} When `net` is not money, `rate` is negative or
 * not finite, or the result is outside the safe integer range.
 * @example
 * addTax({ net: { amount: 999, currency: "EUR" }, rate: 19 }) // { net: { amount: 999, currency: "EUR" }, tax: { amount: 190, currency: "EUR" }, gross: { amount: 1189, currency: "EUR" } }
 * @see {@link extractTax}
 * @see {@link addTaxes} Several taxes at once.
 */
export function addTax({
    net,
    rate,
    mode = "halfExpand",
}: AddTaxArgumentsType): { net: MoneyType; tax: MoneyType; gross: MoneyType } {
    assertMoney(net, "addTax", "net");
    const result = getTaxBreakdown({
        money: net,
        taxes: [{ name: "tax", rate }],
        isIncluded: false,
        mode,
        functionName: "addTax",
    });

    return { net: result.net, tax: result.tax, gross: result.gross };
}
