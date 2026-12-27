import type { RoundingModeType } from "@sgx4u/number";
import type { MoneyType } from "../types/money.type.js";

export type CalculateCompoundInterestArgumentsType = {
    /** What is invested at the start. */
    principal: MoneyType;
    /** The yearly rate in percent, 0 or more: 6 is 6%. */
    rate: number;
    /** How long, in years; with `periodsPerYear` a whole number of periods. */
    years: number;
    /**
     * How often interest is added in a year: 1 yearly, 12 monthly, 365 daily.
     *
     * @defaultValue `1`
     */
    periodsPerYear?: number;
    /** What is added in every period, in the currency of the principal. */
    deposit?: MoneyType;
    /**
     * Whether a deposit is made at the start of a period and so earns interest
     * in it.
     *
     * @defaultValue `false`
     */
    isDepositAtStart?: boolean;
    /**
     * How a value between two minor units is rounded.
     *
     * @defaultValue `"halfExpand"`
     */
    mode?: RoundingModeType;
};
