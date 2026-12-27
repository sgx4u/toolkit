import type { RoundingModeType } from "@sgx4u/number";
import type { MoneyType } from "../types/money.type.js";
import type { DiscountType } from "../types/discount.type.js";

export type ApplyDiscountsArgumentsType = {
    /** The price, 0 or more. */
    money: MoneyType;
    /** The discounts, applied first to last. */
    discounts: readonly DiscountType[];
    /**
     * How a value between two minor units is rounded. It applies to
     * each amount taken off.
     *
     * @defaultValue `"halfExpand"`
     */
    mode?: RoundingModeType;
};

export type DiscountsResultType = {
    /** The price after every discount. */
    total: MoneyType;
    /** The sum of what was taken off. */
    discount: MoneyType;
    /** What each discount took off, in the order given. */
    discounts: MoneyType[];
};
