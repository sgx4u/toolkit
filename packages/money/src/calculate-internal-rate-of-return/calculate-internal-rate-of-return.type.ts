import type { MoneyType } from "../types/money.type.js";

export type CashFlowType = {
    /** The money moved: negative when paid in, positive when received. */
    amount: MoneyType;
    /** The day it moved. */
    date: Date;
};
