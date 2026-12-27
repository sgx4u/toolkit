import type { MoneyType } from "../types/money.type.js";

export type AmortizationRowType = {
    /** Which payment, counted from 1. */
    number: number;
    /** What is paid: `interest` plus `principal`. */
    payment: MoneyType;
    /** The interest for the period. */
    interest: MoneyType;
    /** The part of the loan repaid. */
    principal: MoneyType;
    /** What is still owed after the payment. */
    balance: MoneyType;
};
