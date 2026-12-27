import { getCurrency } from "../get-currency/get-currency.js";
import { findDisplayName } from "../utils/display-name.util.js";
import type { GetCurrencyNameArgumentsType } from "./get-currency-name.type.js";

/**
 * Returns the name of a currency in a locale.
 *
 * The call takes the code, or an object with a locale. The code is any code
 * `getCurrency` reads. The name comes from `Intl.DisplayNames`. Without a
 * locale, or when the runtime has no name in it, the result is the English
 * name of the data. An unknown currency gives `undefined`.
 *
 * @throws {RangeError} When `locale` is not a BCP 47 locale.
 * @example
 * getCurrencyName("INR") // "Indian Rupee"
 * getCurrencyName({ currency: "EUR", locale: "de" }) // "Euro"
 * getCurrencyName({ currency: "JPY", locale: "fr" }) // "yen japonais"
 * getCurrencyName("ZZZ") // undefined
 * @see {@link getCurrency} The whole record.
 */
export function getCurrencyName(
    input: string | GetCurrencyNameArgumentsType,
): string | undefined {
    const { currency: code, locale }: GetCurrencyNameArgumentsType =
        typeof input === "string" ? { currency: input } : input;
    const record = getCurrency(code);
    const localized = findDisplayName({
        functionName: "getCurrencyName",
        type: "currency",
        code: record?.code,
        locale,
    });

    return record && (localized ?? record.name);
}
