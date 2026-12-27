import type { MoneyType } from "../types/money.type.js";

export type AddMoneyArgumentsType = {
    /** The value to start from. */
    first: MoneyType;
    /** The value added to it, in the same currency. */
    second: MoneyType;
};
