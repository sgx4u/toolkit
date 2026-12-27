import type { MoneyType } from "../types/money.type.js";

export type SubtractMoneyArgumentsType = {
    /** The value to start from. */
    first: MoneyType;
    /** The value taken off, in the same currency. */
    second: MoneyType;
};
