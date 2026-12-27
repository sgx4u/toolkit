import { COUNTRIES } from "../data/countries.data.js";
import { getCurrency } from "../get-currency/get-currency.js";
import type { CountryType } from "../get-country/get-country.type.js";
import { sortByName } from "../utils/sort-by-name.util.js";

/**
 * Returns the countries that use a currency, sorted by English name.
 *
 * The currency is any code `getCurrency` reads. An unknown currency, and one
 * no country uses, gives an empty array.
 *
 * @example
 * getCurrencyCountries("chf").map((country) => country.alpha2) // ["LI", "CH"]
 * getCurrencyCountries("XAU") // []
 * @see {@link getCurrency} The currency itself.
 */
export function getCurrencyCountries(currency: string): CountryType[] {
    const code = getCurrency(currency)?.code;
    if (code === undefined) return [];

    return sortByName({
        items: COUNTRIES.filter((country) => country.currencies.includes(code)),
        nameOf: (country) => country.name,
    });
}
