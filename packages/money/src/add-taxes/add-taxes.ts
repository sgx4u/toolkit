import type { AddTaxesArgumentsType } from "./add-taxes.type.js";
import type { TaxBreakdownType } from "../types/tax.type.js";
import { assertMoney } from "../utils/money.util.js";
import { getTaxBreakdown } from "../utils/tax.util.js";

/**
 * Adds several taxes to a net price.
 *
 * Each tax is rounded once from the net price. A compound tax is worked out
 * on the net price plus the exact taxes listed before it, before their
 * rounding. No taxes give a tax of 0.
 *
 * @throws {@link RangeError} When `net` is not money, a rate is negative or
 * not finite, there are more than 100 taxes, or the result is outside the safe
 * integer range.
 * @example
 * addTaxes({ net: { amount: 10000, currency: "CAD" }, taxes: [{ name: "GST", rate: 5 }, { name: "QST", rate: 9.975 }] }).gross // { amount: 11498, currency: "CAD" }
 * @see {@link addTax} One tax.
 * @see {@link extractTaxes}
 * @see {@link sumLineItems} Several lines.
 */
export function addTaxes({
    net,
    taxes,
    mode = "halfExpand",
}: AddTaxesArgumentsType): TaxBreakdownType {
    assertMoney(net, "addTaxes", "net");

    return getTaxBreakdown({
        money: net,
        taxes,
        isIncluded: false,
        mode,
        functionName: "addTaxes",
    });
}
