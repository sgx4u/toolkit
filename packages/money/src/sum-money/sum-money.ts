import type { MoneyType } from "../types/money.type.js";
import type { SumMoneyArgumentsType } from "./sum-money.type.js";
import { assertCurrencyOf, toMoney } from "../utils/money.util.js";

/**
 * Adds a list of money values of one currency.
 *
 * An empty list needs `currency` to give a zero of. Only the total has to be
 * within the safe integer range.
 *
 * @throws {@link RangeError} When a value is not money, the currencies differ,
 * the list is empty with no `currency`, or the total is outside the safe
 * integer range.
 * @example
 * sumMoney([{ amount: 250, currency: "USD" }, { amount: 75, currency: "USD" }]) // { amount: 325, currency: "USD" }
 * sumMoney({ values: [], currency: "EUR" }) // { amount: 0, currency: "EUR" }
 * @see {@link sumMoneyByCurrency} Adds a list of mixed currencies.
 * @see {@link addMoney}
 */
export function sumMoney(
    input: readonly MoneyType[] | SumMoneyArgumentsType,
): MoneyType {
    const { values, currency = values[0]?.currency } = (
        Array.isArray(input) ? { values: input } : input
    ) as SumMoneyArgumentsType;
    if (currency === undefined || !/^[A-Z]{3}$/.test(currency)) {
        throw new RangeError(
            `sumMoney: currency must be three capital letters, given when the list is empty, received ${currency}`,
        );
    }

    let total = 0n;
    for (const value of values) {
        assertCurrencyOf(value, currency, "sumMoney", "values");
        total += BigInt(value.amount);
    }

    return toMoney(total, currency, "sumMoney");
}
