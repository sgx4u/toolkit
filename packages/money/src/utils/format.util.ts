import type { CurrencyDisplayType } from "../types/currency-display.type.js";
import type { FormatMoneyArgumentsType } from "../format-money/format-money.type.js";
import { getCurrencyExponent } from "../get-currency-exponent/get-currency-exponent.js";

export type MoneyFormatterArgumentsType = {
    currency: string;
    locale: string;
    currencyDisplay: CurrencyDisplayType;
    functionName: string;
    /** Whether to write large amounts short, with at most one decimal. */
    isCompact?: boolean;
    signDisplay?: FormatMoneyArgumentsType["signDisplay"];
    currencySign?: FormatMoneyArgumentsType["currencySign"];
    /** Minor-unit amounts to write without decimals when all are whole. */
    hiddenZeroDecimalsOf?: readonly number[] | undefined;
};

/**
 * The formatters made so far, by locale and options, because making one costs
 * several times what using it does.
 */
const formatters = new Map<string, Intl.NumberFormat>();

/** The most formatters kept, so that they cannot fill the memory. */
const maximumFormatters = 100;

/**
 * An `Intl` formatter that writes the ISO 4217 minor digits of the currency,
 * or a `RangeError` for a locale `Intl` cannot read.
 */
export function createMoneyFormatter({
    currency,
    locale,
    currencyDisplay,
    functionName,
    isCompact = false,
    signDisplay = "auto",
    currencySign = "standard",
    hiddenZeroDecimalsOf,
}: MoneyFormatterArgumentsType): Intl.NumberFormat {
    const exponent = getCurrencyExponent(currency);
    const isWhole = hiddenZeroDecimalsOf?.every(
        (amount) => amount % 10 ** exponent === 0,
    );
    const digits = isWhole ? 0 : exponent;
    const options = {
        style: "currency",
        currency,
        currencyDisplay,
        currencySign,
        signDisplay,
        notation: isCompact ? "compact" : "standard",
        minimumFractionDigits: isCompact ? 0 : digits,
        maximumFractionDigits: isCompact ? 1 : digits,
    } as const;
    const key = JSON.stringify([locale, options]);
    let formatter = formatters.get(key);
    if (formatter === undefined) {
        try {
            formatter = new Intl.NumberFormat(locale, options);
        } catch {
            throw new RangeError(
                `${functionName}: locale must be a language tag such as en-US, received ${locale}`,
            );
        }

        if (formatters.size >= maximumFormatters) formatters.clear();
        formatters.set(key, formatter);
    }

    return formatter;
}
