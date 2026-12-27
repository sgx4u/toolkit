import type { MoneyType } from "../types/money.type.js";

export type SplitMoneyEvenlyArgumentsType = {
    /** The value to split. */
    money: MoneyType;
    /** How many parts, a whole number from 1 to 100000. */
    count: number;
};
