import type { RoundingModeType } from "@sgx4u/number";
import type { MoneyType } from "../types/money.type.js";

export type MultiplyMoneyArgumentsType = {
    /** The value to multiply. */
    money: MoneyType;
    /** What to multiply by: a number or a plain decimal string. */
    factor: number | string;
    /**
     * How a value between two minor units is rounded.
     *
     * @defaultValue `"halfExpand"`
     */
    mode?: RoundingModeType;
};
