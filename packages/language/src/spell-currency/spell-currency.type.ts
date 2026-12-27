import type { NumberSystemType } from "../spell-number/spell-number.type.js";

/** Arguments for {@link spellCurrency}. */
export type SpellCurrencyArgumentsType = {
    /** The amount of money in the major unit, such as dollars. */
    amount: number;
    /** A three-letter ISO 4217 code, such as `"USD"`, in any letter case. */
    currency: string;
    /**
     * `"indian"` groups by thousand, lakh and crore.
     *
     * @defaultValue "international"
     */
    system?: NumberSystemType;
};
