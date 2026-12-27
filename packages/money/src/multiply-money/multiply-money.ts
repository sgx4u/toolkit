import type { MoneyType } from "../types/money.type.js";
import type { MultiplyMoneyArgumentsType } from "./multiply-money.type.js";
import { divideRounded, readRatio } from "../utils/decimal.util.js";
import { assertMoney, toMoney } from "../utils/money.util.js";

/**
 * Multiplies a money value by a factor, rounding once.
 *
 * The factor is read as the decimal it is written as and the product is exact
 * before it is rounded, so `1.005` times 100 cents rounds as 100.5.
 *
 * @throws {@link RangeError} When `money` is not money, `factor` is not a
 * number or is a text of more than 100 characters, or the result is outside
 * the safe integer range.
 * @example
 * multiplyMoney({ money: { amount: 100, currency: "USD" }, factor: "1.005" }) // { amount: 101, currency: "USD" }
 * @see {@link divideMoney}
 */
export function multiplyMoney({
    money,
    factor,
    mode = "halfExpand",
}: MultiplyMoneyArgumentsType): MoneyType {
    assertMoney(money, "multiplyMoney", "money");
    const ratio = readRatio(factor);
    if (ratio === undefined) {
        throw new RangeError(
            `multiplyMoney: factor must be a finite number, received ${factor}`,
        );
    }

    return toMoney(
        divideRounded(
            BigInt(money.amount) * ratio.numerator,
            ratio.denominator,
            mode,
        ),
        money.currency,
        "multiplyMoney",
    );
}
