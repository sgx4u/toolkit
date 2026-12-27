import type { MoneyType } from "../types/money.type.js";
import type { AddMoneyArgumentsType } from "./add-money.type.js";
import { assertCurrencyOf, assertMoney, toMoney } from "../utils/money.util.js";

/**
 * Adds two money values of one currency.
 *
 * @throws {@link RangeError} When a value is not money, the currencies differ
 * or the result is outside the safe integer range.
 * @example
 * addMoney({ first: { amount: 250, currency: "USD" }, second: { amount: 75, currency: "USD" } }) // { amount: 325, currency: "USD" }
 * @see {@link subtractMoney}
 * @see {@link sumMoney} Adds a list.
 */
export function addMoney({ first, second }: AddMoneyArgumentsType): MoneyType {
    assertMoney(first, "addMoney", "first");
    assertCurrencyOf(second, first.currency, "addMoney", "second");

    return toMoney(first.amount + second.amount, first.currency, "addMoney");
}
