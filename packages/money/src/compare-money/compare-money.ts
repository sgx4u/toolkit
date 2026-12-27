import type { CompareMoneyArgumentsType } from "./compare-money.type.js";
import { assertCurrencyOf, assertMoney } from "../utils/money.util.js";

/**
 * Compares two money values of one currency.
 *
 * The result is -1 when `first` is smaller, 1 when it is larger and 0 when they
 * are equal, so it can sort a list.
 *
 * @throws {@link RangeError} When a value is not money or the currencies differ.
 * @example
 * compareMoney({ first: { amount: 1, currency: "USD" }, second: { amount: 2, currency: "USD" } }) // -1
 * @see {@link subtractMoney} The difference itself.
 */
export function compareMoney({
    first,
    second,
}: CompareMoneyArgumentsType): -1 | 0 | 1 {
    assertMoney(first, "compareMoney", "first");
    assertCurrencyOf(second, first.currency, "compareMoney", "second");

    return Math.sign(first.amount - second.amount) as -1 | 0 | 1;
}
