import type { ExtractTaxesArgumentsType } from "./extract-taxes.type.js";
import type { TaxBreakdownType } from "../types/tax.type.js";
import { assertMoney } from "../utils/money.util.js";
import { getTaxBreakdown } from "../utils/tax.util.js";

/**
 * Takes several taxes out of a price that includes them.
 *
 * Each tax is its exact share of the gross price, rounded once, and the net
 * price is the rest, so the parts always add up to the gross. A tax never takes
 * more than the earlier ones left of the price, so on a tiny amount a later one
 * can be less than its share. Compound taxes are read as {@link addTaxes} adds
 * them. No taxes give a tax of 0.
 *
 * @throws {@link RangeError} When `gross` is not money, a rate is negative or
 * not finite, there are more than 100 taxes, or the result is outside the safe
 * integer range.
 * @example
 * extractTaxes({ gross: { amount: 11800, currency: "INR" }, taxes: [{ name: "CGST", rate: 9 }, { name: "SGST", rate: 9 }] }).net // { amount: 10000, currency: "INR" }
 * @see {@link extractTax} One tax.
 * @see {@link addTaxes}
 */
export function extractTaxes({
    gross,
    taxes,
    mode = "halfExpand",
}: ExtractTaxesArgumentsType): TaxBreakdownType {
    assertMoney(gross, "extractTaxes", "gross");

    return getTaxBreakdown({
        money: gross,
        taxes,
        isIncluded: true,
        mode,
        functionName: "extractTaxes",
    });
}
