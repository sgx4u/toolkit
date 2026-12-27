import type { GetCurrencySymbolArgumentsType } from "./get-currency-symbol.type.js";

/**
 * Returns the symbol a locale writes for a currency.
 *
 * A code that `Intl` does not know the symbol of comes back in capitals. A code
 * that is not three letters, or a malformed locale, gives `undefined`.
 *
 * @example
 * getCurrencySymbol("INR") // "₹"
 * getCurrencySymbol({ currency: "USD", locale: "en-CA" }) // "US$"
 * getCurrencySymbol({ currency: "USD", locale: "en-CA", narrow: true }) // "$"
 * @see {@link parseCurrency} Reads an amount with its symbol.
 */
export function getCurrencySymbol(
    input: string | GetCurrencySymbolArgumentsType,
): string | undefined {
    const {
        currency,
        locale = "en",
        narrow = false,
    } = typeof input === "string" ? { currency: input } : input;
    try {
        const formatter = new Intl.NumberFormat(locale, {
            style: "currency",
            currency,
            currencyDisplay: narrow ? "narrowSymbol" : "symbol",
        });

        return formatter
            .formatToParts(0)
            .find((part) => part.type === "currency")?.value;
    } catch {
        return undefined;
    }
}
