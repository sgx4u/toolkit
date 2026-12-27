import type { RoundingModeType } from "@sgx4u/number";
import type { MoneyType } from "../types/money.type.js";

export type DivideMoneyArgumentsType = {
    /** The value to divide. */
    money: MoneyType;
    /** What to divide by, not 0: a number or a plain decimal string. */
    divisor: number | string;
    /**
     * How a value between two minor units is rounded.
     *
     * @defaultValue `"halfExpand"`
     */
    mode?: RoundingModeType;
};
