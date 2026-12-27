import type { RoundingModeType } from "@sgx4u/number";
import type { MoneyType } from "../types/money.type.js";

export type CalculateLoanPaymentArgumentsType = {
    /** What is borrowed, 0 or more. */
    principal: MoneyType;
    /** The yearly rate in percent, 0 or more: 8 is 8%. */
    rate: number;
    /** How many payments, a whole number from 1 to 12000. */
    payments: number;
    /**
     * How many payments are made in a year.
     *
     * @defaultValue `12`
     */
    paymentsPerYear?: number;
    /**
     * How a value between two minor units is rounded.
     *
     * @defaultValue `"halfExpand"`
     */
    mode?: RoundingModeType;
};
