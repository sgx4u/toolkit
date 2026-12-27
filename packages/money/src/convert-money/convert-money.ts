import type { MoneyType } from "../types/money.type.js";
import type { ConvertMoneyArgumentsType } from "./convert-money.type.js";
import { divideRounded, readRatio } from "../utils/decimal.util.js";
import {
    assertCurrencyCode,
    assertMoney,
    toMoney,
} from "../utils/money.util.js";
import { getCurrencyExponent } from "../get-currency-exponent/get-currency-exponent.js";

/**
 * Converts a money value to another currency with a rate you give.
 *
 * The rate is in major units: how much of `to` one unit of the value's currency
 * buys. The different minor digits of the two currencies are allowed for, and
 * the exact result is rounded once.
 *
 * @throws {@link RangeError} When `money` is not money, `to` is not three
 * letters, `rate` is not above 0 or is a text of more than 100 characters, or
 * the result is outside the safe integer range.
 * @example
 * convertMoney({ money: { amount: 1000, currency: "USD" }, to: "JPY", rate: "151.235" }) // { amount: 1512, currency: "JPY" }
 */
export function convertMoney({
    money,
    to,
    rate,
    mode = "halfEven",
}: ConvertMoneyArgumentsType): MoneyType {
    assertMoney(money, "convertMoney", "money");
    assertCurrencyCode(to, "convertMoney", "to");
    const ratio = readRatio(rate);
    if (ratio === undefined || ratio.numerator <= 0n) {
        throw new RangeError(
            `convertMoney: rate must be a number above 0, received ${rate}`,
        );
    }

    const currency = to.toUpperCase();
    const amount = divideRounded(
        BigInt(money.amount) *
            ratio.numerator *
            10n ** BigInt(getCurrencyExponent(currency)),
        ratio.denominator * 10n ** BigInt(getCurrencyExponent(money.currency)),
        mode,
    );

    return toMoney(amount, currency, "convertMoney");
}
