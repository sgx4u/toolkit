import type { MoneyType } from "../types/money.type.js";

/** Throws unless `currency` is three letters, in any case. */
export function assertCurrencyCode(
    currency: string,
    functionName: string,
    argument: string,
): void {
    if (!/^[A-Za-z]{3}$/.test(currency)) {
        throw new RangeError(
            `${functionName}: ${argument} must be a three-letter currency code, received ${currency}`,
        );
    }
}

/** Throws unless `money` has a safe integer amount and a capital code. */
export function assertMoney(
    money: MoneyType,
    functionName: string,
    argument: string,
): void {
    if (!Number.isSafeInteger(money.amount)) {
        throw new RangeError(
            `${functionName}: ${argument}.amount must be a safe integer of minor units, received ${money.amount}`,
        );
    }
    if (!/^[A-Z]{3}$/.test(money.currency)) {
        throw new RangeError(
            `${functionName}: ${argument}.currency must be three capital letters, received ${money.currency}`,
        );
    }
}

/** Throws unless `money` is valid and counts in `currency`. */
export function assertCurrencyOf(
    money: MoneyType,
    currency: string,
    functionName: string,
    argument: string,
): void {
    assertMoney(money, functionName, argument);
    if (money.currency !== currency) {
        throw new RangeError(
            `${functionName}: ${argument}.currency must be ${currency}, received ${money.currency}`,
        );
    }
}

/**
 * A money value of `amount`, or a `RangeError` when it is outside the safe
 * integer range.
 */
export function toMoney(
    amount: bigint | number,
    currency: string,
    functionName: string,
): MoneyType {
    const value = Number(amount);
    if (!Number.isSafeInteger(value)) {
        throw new RangeError(
            `${functionName}: the result must be a safe integer of minor units, received ${amount}`,
        );
    }

    // Adding 0 turns -0 into 0.
    return { amount: value + 0, currency };
}
