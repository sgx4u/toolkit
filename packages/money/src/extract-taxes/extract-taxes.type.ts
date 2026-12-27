import type { RoundingModeType } from "@sgx4u/number";
import type { MoneyType } from "../types/money.type.js";
import type { TaxType } from "../types/tax.type.js";

export type ExtractTaxesArgumentsType = {
    /** The price with the taxes in it. */
    gross: MoneyType;
    /** The taxes, at most 100. A compound one builds on those before it. */
    taxes: readonly TaxType[];
    /**
     * How a value between two minor units is rounded.
     *
     * @defaultValue `"halfExpand"`
     */
    mode?: RoundingModeType;
};
