import type { RoundingModeType } from "@sgx4u/number";
import type { MoneyType } from "../types/money.type.js";
import type { DiscountType } from "../types/discount.type.js";

export type ApplyDiscountArgumentsType = {
    /** The price, 0 or more. */
    money: MoneyType;
    /** A percentage or a fixed amount. */
    discount: DiscountType;
    /**
     * How a value between two minor units is rounded. It applies to
     * the amount taken off.
     *
     * @defaultValue `"halfExpand"`
     */
    mode?: RoundingModeType;
};
