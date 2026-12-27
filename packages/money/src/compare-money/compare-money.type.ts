import type { MoneyType } from "../types/money.type.js";

export type CompareMoneyArgumentsType = {
    /** The value compared. */
    first: MoneyType;
    /** The value it is compared with, in the same currency. */
    second: MoneyType;
};
