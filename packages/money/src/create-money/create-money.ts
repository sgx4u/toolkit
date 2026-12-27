import type { MoneyType } from "../types/money.type.js";
import { assertCurrencyCode } from "../utils/money.util.js";

/**
 * Creates a money value from minor units and a currency code.
 *
 * The code is written in capital letters. Any three letters are taken; whether
 * a currency of that code exists is not checked.
 *
 * @throws {@link RangeError} When `amount` is not a safe integer or `currency`
 * is not three letters.
 * @example
 * createMoney({ amount: 1234, currency: "usd" }) // { amount: 1234, currency: "USD" }
 * @see {@link fromMajorUnits} Reads an amount such as `"12.34"`.
 * @see {@link isMoney}
 */
export function createMoney({ amount, currency }: MoneyType): MoneyType {
    assertCurrencyCode(currency, "createMoney", "currency");

    // `toMoney` would read a missing amount such as `null` as 0.
    if (!Number.isSafeInteger(amount)) {
        throw new RangeError(
            `createMoney: amount must be a safe integer of minor units, received ${amount}`,
        );
    }

    // Adding 0 turns -0 into 0.
    return { amount: amount + 0, currency: currency.toUpperCase() };
}
