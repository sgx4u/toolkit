import { currencyExponents } from "../data/currency-exponents.data.js";
import { assertCurrencyCode } from "../utils/money.util.js";

/**
 * Returns the number of minor digits of a currency.
 *
 * The digits are those of ISO 4217, from a table in the package: 0 for JPY, 2
 * for USD and INR, 3 for KWD, 4 for CLF. They can differ from what `Intl`
 * shows by default, which gives HUF and IDR none. A code that is not in the
 * table has 2.
 *
 * @throws {@link RangeError} When `currency` is not three letters.
 * @example
 * getCurrencyExponent("JPY") // 0
 * getCurrencyExponent("HUF") // 2
 * getCurrencyExponent("kwd") // 3
 * @see {@link toMajorUnits}
 */
export function getCurrencyExponent(currency: string): number {
    assertCurrencyCode(currency, "getCurrencyExponent", "currency");

    return currencyExponents.get(currency.toUpperCase()) ?? 2;
}
