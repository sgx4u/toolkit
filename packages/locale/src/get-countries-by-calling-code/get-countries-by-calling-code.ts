import { callingCodeCountries } from "../data/calling-codes.data.js";
import { COUNTRIES } from "../data/countries.data.js";
import { getCountry } from "../get-country/get-country.js";
import type { CountryType } from "../get-country/get-country.type.js";

/**
 * Returns the countries that share a telephone country code, the main one
 * first.
 *
 * The code is its digits, with or without a leading `+`, such as `"+44"`. An
 * area code is not part of it: `"+1 264"` gives an empty array, as an unknown
 * code does.
 *
 * @example
 * getCountriesByCallingCode("+91").map((country) => country.alpha2) // ["IN"]
 * getCountriesByCallingCode("44").map((country) => country.alpha2) // ["GB", "GG", "IM", "JE"]
 * getCountriesByCallingCode("999") // []
 * @see {@link getCountry} Gives the calling code of a country.
 */
export function getCountriesByCallingCode(callingCode: string): CountryType[] {
    const digits = callingCode.startsWith("+")
        ? callingCode.slice(1)
        : callingCode;
    if (!/^\d+$/.test(digits)) return [];
    const shared = callingCodeCountries[digits];
    if (shared === undefined) {
        return COUNTRIES.filter((country) => country.callingCode === digits);
    }

    return shared
        .map((code) => getCountry(code))
        .filter((country) => country !== undefined);
}
