import type { MoneyType } from "../types/money.type.js";
import { allocateByWeights } from "@sgx4u/number";
import type { AllocateMoneyArgumentsType } from "./allocate-money.type.js";
import { assertMoney } from "../utils/money.util.js";

/**
 * Splits a money value by ratios into parts that add up to it exactly.
 *
 * A ratio is read as the decimal it is written as, so `[0.35, 0.65]` splits
 * like `[35, 65]`. Ratios of more than 15 digits, such as `[100, 100 / 3]`, are
 * weighed to the precision of a number.
 *
 * Each part starts at its exact share rounded towards zero. The minor units
 * left over go one each to the parts that lost the largest fraction, the
 * earlier part first on a tie. A ratio of 0 gets 0. A negative value is split
 * as its size, and each part is negative.
 *
 * @throws {@link RangeError} When `money` is not money, a ratio is negative or
 * not finite, or no ratio is above 0.
 * @example
 * allocateMoney({ money: { amount: 10, currency: "USD" }, ratios: [1, 99] }) // [{ amount: 0, currency: "USD" }, { amount: 10, currency: "USD" }]
 * allocateMoney({ money: { amount: 100, currency: "USD" }, ratios: [70, 20, 10] }) // [{ amount: 70, currency: "USD" }, { amount: 20, currency: "USD" }, { amount: 10, currency: "USD" }]
 * @see {@link splitMoneyEvenly}
 */
export function allocateMoney({
    money,
    ratios,
}: AllocateMoneyArgumentsType): MoneyType[] {
    assertMoney(money, "allocateMoney", "money");
    const isUsable =
        ratios.every((ratio) => ratio >= 0 && ratio < Infinity) &&
        ratios.some((ratio) => ratio > 0);
    if (!isUsable) {
        throw new RangeError(
            `allocateMoney: ratios must be finite numbers of 0 or more with one above 0, received [${ratios.slice(0, 10).join(", ")}]`,
        );
    }

    return allocateByWeights({
        total: money.amount,
        weights: ratios,
    }).map((amount) => ({ amount, currency: money.currency }));
}
