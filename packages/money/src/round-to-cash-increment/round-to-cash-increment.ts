import type { MoneyType } from "../types/money.type.js";
import type { RoundToCashIncrementArgumentsType } from "./round-to-cash-increment.type.js";
import { divideRounded } from "../utils/decimal.util.js";
import { toMinorUnits } from "../utils/minor-units.util.js";
import { assertMoney, toMoney } from "../utils/money.util.js";

/**
 * Rounds a money value to a multiple of the smallest coin in use.
 *
 * Cash totals are rounded where the small coins are gone, such as to 0.05 Swiss
 * francs or 1 Swedish krona.
 *
 * @throws {@link RangeError} When `money` is not money, `increment` is not
 * above 0, is finer than a minor unit or is a text of more than 100
 * characters, or the result is outside the safe integer range.
 * @example
 * roundToCashIncrement({ money: { amount: 1232, currency: "CHF" }, increment: "0.05" }) // { amount: 1230, currency: "CHF" }
 * roundToCashIncrement({ money: { amount: 1250, currency: "SEK" }, increment: 1 }) // { amount: 1300, currency: "SEK" }
 */
export function roundToCashIncrement({
    money,
    increment,
    mode = "halfExpand",
}: RoundToCashIncrementArgumentsType): MoneyType {
    assertMoney(money, "roundToCashIncrement", "money");
    const step = toMinorUnits(
        increment,
        money.currency,
        "roundToCashIncrement",
        "increment",
    );
    if (step <= 0n) {
        throw new RangeError(
            `roundToCashIncrement: increment must be above 0, received ${increment}`,
        );
    }

    return toMoney(
        divideRounded(BigInt(money.amount), step, mode) * step,
        money.currency,
        "roundToCashIncrement",
    );
}
