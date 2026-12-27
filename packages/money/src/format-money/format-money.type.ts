import type { CurrencyDisplayType } from "../types/currency-display.type.js";
import type { MoneyType } from "../types/money.type.js";

export type FormatMoneyArgumentsType = {
    /** The value to write. */
    money: MoneyType;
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
     * Which amounts get a sign: `"auto"` the negative ones, `"always"` every
     * one, zero too, `"exceptZero"` every one but zero, and `"never"` none, so
     * a negative amount reads like a positive one.
     *
     * @defaultValue `"auto"`
     */
    signDisplay?: "auto" | "always" | "exceptZero" | "never";
    /**
     * `"accounting"` writes a negative amount as accounts do in the locale,
     * such as `($5.00)` in English. Some locales, such as German, write it
     * with a minus sign either way.
     *
     * @defaultValue `"standard"`
     */
    currencySign?: "standard" | "accounting";
    /**
     * Whether to leave the decimals out of a whole amount, so that 20 dollars
     * is `$20`. An amount with cents keeps all its decimals, as `$20.50`.
     *
     * @defaultValue `false`
     */
    hidesZeroDecimals?: boolean;
};
