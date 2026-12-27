import type { RoundingModeType } from "@sgx4u/number";
import type { MoneyType } from "../types/money.type.js";

export type RoundToCashIncrementArgumentsType = {
    /** The value to round. */
    money: MoneyType;
    /** The smallest coin in major units, such as `"0.05"` or `1`. */
    increment: number | string;
    /**
     * How a value between two multiples of the increment is rounded.
     *
     * @defaultValue `"halfExpand"`
     */
    mode?: RoundingModeType;
};
