import type { RoundingModeType } from "@sgx4u/number";
import type { MoneyType } from "../types/money.type.js";

export type ExtractTaxArgumentsType = {
    /** The price with the tax in it. */
    gross: MoneyType;
    /** The tax rate in percent, 0 or more: 18 is 18%. */
    rate: number;
    /**
     * How a value between two minor units is rounded.
     *
     * @defaultValue `"halfExpand"`
     */
    mode?: RoundingModeType;
};
