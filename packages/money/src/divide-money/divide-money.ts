import type { MoneyType } from "../types/money.type.js";
import type { DivideMoneyArgumentsType } from "./divide-money.type.js";
import { divideRounded, readRatio } from "../utils/decimal.util.js";
import { assertMoney, toMoney } from "../utils/money.util.js";

/**
 * Divides a money value by a number, rounding once.
 *
 * The result of a division loses the remainder; use
 * {@link splitMoneyEvenly} to share a value without losing any.
 *
 * @throws {@link RangeError} When `money` is not money, `divisor` is 0 or not a
 * number or is a text of more than 100 characters, or the result is outside
 * the safe integer range.
 * @example
 * divideMoney({ money: { amount: 1000, currency: "USD" }, divisor: 3 }) // { amount: 333, currency: "USD" }
 * @see {@link multiplyMoney}
 * @see {@link splitMoneyEvenly}
 */
export function divideMoney({
    money,
    divisor,
    mode = "halfExpand",
}: DivideMoneyArgumentsType): MoneyType {
    assertMoney(money, "divideMoney", "money");
    const ratio = readRatio(divisor);
    if (ratio === undefined || ratio.numerator === 0n) {
        throw new RangeError(
            `divideMoney: divisor must be a finite number other than 0, received ${divisor}`,
        );
    }

    const sign = ratio.numerator < 0n ? -1n : 1n;

    return toMoney(
        divideRounded(
            BigInt(money.amount) * ratio.denominator * sign,
            ratio.numerator * sign,
            mode,
        ),
        money.currency,
        "divideMoney",
    );
}
