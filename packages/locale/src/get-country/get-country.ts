import { COUNTRIES } from "../data/countries.data.js";
import type { CountryType } from "./get-country.type.js";

let countryByCode: Map<string, CountryType> | undefined;

/**
 * Returns a country by any of its codes.
 *
 * The code is the alpha-2, the alpha-3 or the numeric code, in any letter
 * case. A numeric code may leave its leading zeros out. An unknown code gives
 * `undefined`. The record is shared, so do not change it.
 *
 * @example
 * getCountry("in")?.name // "India"
 * getCountry("DEU")?.alpha2 // "DE"
 * getCountry("4")?.alpha2 // "AF"
 * getCountry("UK") // undefined
 * @see {@link findCountryByName} Finds a country by its name.
 * @see {@link COUNTRIES} Every country.
 */
export function getCountry(code: string): CountryType | undefined {
    const key = code.toUpperCase();

    return readCountries().get(
        /^\d{1,3}$/.test(key) ? key.padStart(3, "0") : key,
    );
}

/** The countries by each of their codes, built on the first call. */
function readCountries(): Map<string, CountryType> {
    countryByCode ??= new Map(
        COUNTRIES.flatMap((country) =>
            [country.alpha2, country.alpha3, country.numeric]
                .filter((code) => code !== undefined)
                .map((code): [string, CountryType] => [code, country]),
        ),
    );

    return countryByCode;
}
