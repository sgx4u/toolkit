import type { MoneyType } from "../types/money.type.js";
import type { SubtractMoneyArgumentsType } from "./subtract-money.type.js";
import { assertCurrencyOf, assertMoney, toMoney } from "../utils/money.util.js";

/**
 * Subtracts one money value from another of the same currency.
 *
 * @throws {@link RangeError} When a value is not money, the currencies differ
 * or the result is outside the safe integer range.
 * @example
 * subtractMoney({ first: { amount: 250, currency: "USD" }, second: { amount: 300, currency: "USD" } }) // { amount: -50, currency: "USD" }
 * @see {@link addMoney}
 * @see {@link sumMoney} Adds a list.
 */
export function subtractMoney({
    first,
    second,
}: SubtractMoneyArgumentsType): MoneyType {
    assertMoney(first, "subtractMoney", "first");
    assertCurrencyOf(second, first.currency, "subtractMoney", "second");

    return toMoney(
        first.amount - second.amount,
        first.currency,
        "subtractMoney",
    );
}
