import type { MoneyType } from "../types/money.type.js";
import type { FromMajorUnitsArgumentsType } from "./from-major-units.type.js";
import { assertCurrencyCode, toMoney } from "../utils/money.util.js";
import { toMinorUnits } from "../utils/minor-units.util.js";

/**
 * Creates a money value from a decimal string or number of major units.
 *
 * The amount is read as the decimal it is written as, so `19.99` dollars is
 * exactly 1999 cents. Nothing is rounded: an amount with more decimals than the
 * currency has is an error, and so is the result of float arithmetic such as
 * `0.1 + 0.2`. Trailing zeros do not count as decimals.
 *
 * @throws {@link RangeError} When `value` is not a plain decimal number, has
 * more decimals than the currency, or is outside the safe integer range in
 * minor units, when a text `value` is longer than 100 characters, or when
 * `currency` is not three letters.
 * @example
 * fromMajorUnits({ value: "12.34", currency: "USD" }) // { amount: 1234, currency: "USD" }
 * fromMajorUnits({ value: 5, currency: "KWD" }) // { amount: 5000, currency: "KWD" }
 * @see {@link toMajorUnits} The other way round.
 * @see {@link parseMoney} Reads formatted text.
 */
export function fromMajorUnits({
    value,
    currency,
}: FromMajorUnitsArgumentsType): MoneyType {
    assertCurrencyCode(currency, "fromMajorUnits", "currency");
    const code = currency.toUpperCase();

    return toMoney(
        toMinorUnits(value, code, "fromMajorUnits", "value"),
        code,
        "fromMajorUnits",
    );
}
