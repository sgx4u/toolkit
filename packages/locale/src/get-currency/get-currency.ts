import { CURRENCIES } from "../data/currencies.data.js";
import type { CurrencyType } from "./get-currency.type.js";

let currencyByCode: Map<string, CurrencyType> | undefined;

/**
 * Returns a currency by its code.
 *
 * The code is the three letters, in any case, or the three digits of ISO 4217,
 * which may leave its leading zeros out. An unknown or withdrawn code gives
 * `undefined`. The record is shared, so do not change it.
 *
 * `minorDigits` is the number ISO 4217 gives. `Intl.NumberFormat` shows fewer
 * digits for some currencies, such as none for HUF, so do not take it from
 * there to turn an amount into minor units.
 *
 * @example
 * getCurrency("usd")?.name // "US Dollar"
 * getCurrency("HUF")?.minorDigits // 2
 * getCurrency("392")?.code // "JPY"
 * getCurrency("8")?.code // "ALL"
 * getCurrency("DEM") // undefined
 * @see {@link CURRENCIES} Every currency.
 * @see {@link getCurrencyCountries} The countries that use it.
 */
export function getCurrency(code: string): CurrencyType | undefined {
    const key = code.toUpperCase();

    return readCurrencies().get(
        /^\d{1,3}$/.test(key) ? key.padStart(3, "0") : key,
    );
}

/** The currencies by both codes, built on the first call. */
function readCurrencies(): Map<string, CurrencyType> {
    currencyByCode ??= new Map(
        CURRENCIES.flatMap((currency): [string, CurrencyType][] => [
            [currency.code, currency],
            [currency.numeric, currency],
        ]),
    );

    return currencyByCode;
}
