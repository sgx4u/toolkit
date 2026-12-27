import type { MoneyType } from "../types/money.type.js";

/**
 * Tells whether a value is a well-formed money value.
 *
 * It is an object with a safe integer `amount` and a `currency` of three
 * capital letters. Other properties are allowed.
 *
 * @example
 * isMoney({ amount: 1234, currency: "USD" }) // true
 * isMoney({ amount: 12.34, currency: "USD" }) // false
 * @see {@link createMoney}
 */
export function isMoney(value: unknown): value is MoneyType {
    if (typeof value !== "object" || value === null) return false;

    const { amount, currency } = value as Partial<MoneyType>;

    return (
        Number.isSafeInteger(amount) &&
        typeof currency === "string" &&
        /^[A-Z]{3}$/.test(currency)
    );
}
