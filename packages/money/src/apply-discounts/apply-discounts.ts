import type { MoneyType } from "../types/money.type.js";
import type {
    ApplyDiscountsArgumentsType,
    DiscountsResultType,
} from "./apply-discounts.type.js";
import { getDiscountAmount } from "../utils/discount.util.js";
import { assertMoney, toMoney } from "../utils/money.util.js";

/**
 * Applies several discounts to a price, in order, and reports what each took
 * off.
 *
 * A percentage counts on the price left by the discounts before it, and
 * takes off at most its `maximum` when it has one. The price never goes below
 * zero, and the amounts taken off add up to the difference.
 *
 * @throws {@link RangeError} When the price is not money or is negative, a
 * percentage is not from 0 to 100, or a fixed amount or a `maximum` is negative
 * or in another currency.
 * @example
 * applyDiscounts({ money: { amount: 10000, currency: "USD" }, discounts: [{ percent: 10 }, { amount: { amount: 500, currency: "USD" } }] }).total // { amount: 8500, currency: "USD" }
 * @see {@link applyDiscount}
 */
export function applyDiscounts({
    money,
    discounts,
    mode = "halfExpand",
}: ApplyDiscountsArgumentsType): DiscountsResultType {
    assertMoney(money, "applyDiscounts", "money");
    if (money.amount < 0) {
        throw new RangeError(
            `applyDiscounts: money.amount must be 0 or more, received ${money.amount}`,
        );
    }

    const write = (amount: number): MoneyType =>
        toMoney(amount, money.currency, "applyDiscounts");
    let price = money.amount;
    const taken = discounts.map((discount) => {
        const amount = getDiscountAmount({
            price,
            currency: money.currency,
            discount,
            mode,
            functionName: "applyDiscounts",
        });
        price -= amount;

        return write(amount);
    });

    return {
        total: write(price),
        discount: write(money.amount - price),
        discounts: taken,
    };
}
