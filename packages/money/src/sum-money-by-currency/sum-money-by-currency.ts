import type { MoneyType } from "../types/money.type.js";
import { assertMoney, toMoney } from "../utils/money.util.js";

/**
 * Adds a list of money values, with one total for each currency.
 *
 * The totals are in the order each currency first appears. An empty list gives
 * `[]`.
 *
 * @throws {@link RangeError} When a value is not money or a total is outside
 * the safe integer range.
 * @example
 * sumMoneyByCurrency([{ amount: 5, currency: "USD" }, { amount: 7, currency: "EUR" }, { amount: 1, currency: "USD" }]) // [{ amount: 6, currency: "USD" }, { amount: 7, currency: "EUR" }]
 * @see {@link sumMoney}
 */
export function sumMoneyByCurrency(values: readonly MoneyType[]): MoneyType[] {
    const totals = new Map<string, bigint>();
    for (const value of values) {
        assertMoney(value, "sumMoneyByCurrency", "values");
        totals.set(
            value.currency,
            (totals.get(value.currency) ?? 0n) + BigInt(value.amount),
        );
    }

    return Array.from(totals, ([currency, total]) =>
        toMoney(total, currency, "sumMoneyByCurrency"),
    );
}
