import type { CurrencyDisplayType } from "../types/currency-display.type.js";
import type { MoneyType } from "../types/money.type.js";

export type FormatMoneyRangeArgumentsType = {
    /** The lower end. */
    from: MoneyType;
    /** The upper end, at least `from`, in the same currency. */
    to: MoneyType;
    /**
     * The locale to write for.
     *
     * @defaultValue `"en"`
     */
    locale?: string;
    /**
     * How the currency is written.
     *
     * @defaultValue `"symbol"`
     */
    currencyDisplay?: CurrencyDisplayType;
    /**
     * Whether to leave the decimals out when both ends are whole amounts, as
     * `$20 – $30`. When either end has cents, both keep their decimals.
     *
     * @defaultValue `false`
     */
    hidesZeroDecimals?: boolean;
};
