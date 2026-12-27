import type { MoneyType } from "../types/money.type.js";
import { assertMoney } from "../utils/money.util.js";
import { getCurrencyExponent } from "../get-currency-exponent/get-currency-exponent.js";

/**
 * Returns the exact decimal string of a money value, in major units.
 *
 * It has as many decimals as the currency, a `.` as the decimal sign and no
 * group separators, so it can go into a database, an API or a form field.
 *
 * @throws {@link RangeError} When `money` is not a money value.
 * @example
 * toMajorUnits({ amount: -5, currency: "USD" }) // "-0.05"
 * toMajorUnits({ amount: 1234, currency: "JPY" }) // "1234"
 * @see {@link fromMajorUnits} The other way round.
 * @see {@link formatMoney} Writes it for a locale.
 */
export function toMajorUnits(money: MoneyType): string {
    assertMoney(money, "toMajorUnits", "money");
    const exponent = getCurrencyExponent(money.currency);
    const digits = String(Math.abs(money.amount)).padStart(exponent + 1, "0");
    const sign = money.amount < 0 ? "-" : "";
    if (exponent === 0) return sign + digits;

    return `${sign}${digits.slice(0, -exponent)}.${digits.slice(-exponent)}`;
}
