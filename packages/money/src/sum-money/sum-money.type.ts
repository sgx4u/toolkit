import type { MoneyType } from "../types/money.type.js";

export type SumMoneyArgumentsType = {
    /** The values to add. */
    values: readonly MoneyType[];
    /**
     * The code every value must have, in capital letters. It is needed when
     * `values` may be empty.
     *
     * @defaultValue The currency of the first value
     */
    currency?: string;
};
