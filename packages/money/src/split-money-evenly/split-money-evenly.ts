import type { MoneyType } from "../types/money.type.js";
import { allocateByWeights } from "@sgx4u/number";
import type { SplitMoneyEvenlyArgumentsType } from "./split-money-evenly.type.js";
import { assertMoney } from "../utils/money.util.js";

/** The most parts, so that a wrong count cannot fill the memory. */
const maximumCount = 100_000;

/**
 * Splits a money value into equal parts that add up to it exactly.
 *
 * The parts differ by at most one minor unit, and those larger in size come
 * first, so -10.00 in 3 is -3.34, -3.33 and -3.33.
 *
 * @throws {@link RangeError} When `money` is not money or `count` is not a
 * whole number from 1 to 100000.
 * @example
 * splitMoneyEvenly({ money: { amount: 1000, currency: "USD" }, count: 3 }) // [{ amount: 334, currency: "USD" }, { amount: 333, currency: "USD" }, { amount: 333, currency: "USD" }]
 * @see {@link allocateMoney} Splits by ratios.
 */
export function splitMoneyEvenly({
    money,
    count,
}: SplitMoneyEvenlyArgumentsType): MoneyType[] {
    assertMoney(money, "splitMoneyEvenly", "money");
    if (!Number.isInteger(count) || count < 1 || count > maximumCount) {
        throw new RangeError(
            `splitMoneyEvenly: count must be a whole number from 1 to ${maximumCount}, received ${count}`,
        );
    }

    return allocateByWeights({
        total: money.amount,
        weights: Array.from({ length: count }, () => 1),
    }).map((amount) => ({ amount, currency: money.currency }));
}
