import type { MoneyType } from "../types/money.type.js";

export type AllocateMoneyArgumentsType = {
    /** The value to split. */
    money: MoneyType;
    /**
     * One weight for each part, 0 or more with at least one above 0. Only the
     * proportion between them counts: `[1, 1]` is the same as `[50, 50]`.
     */
    ratios: readonly number[];
};
