import type { RoundingModeType } from "@sgx4u/number";
import type { MoneyType } from "../types/money.type.js";

export type ConvertMoneyArgumentsType = {
    /** The value to convert. */
    money: MoneyType;
    /** The ISO 4217 code to convert to, in any letter case. */
    to: string;
    /**
     * What one major unit of `money.currency` is worth in major units of `to`,
     * above 0: a number or a plain decimal string.
     */
    rate: number | string;
    /**
     * How a value between two minor units is rounded.
     *
     * @defaultValue `"halfEven"`
     */
    mode?: RoundingModeType;
};
