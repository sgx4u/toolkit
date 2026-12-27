import { postalCodePatternByCountry } from "../data/postal-code-patterns.data.js";

/**
 * Lists the countries `isPostalCode` knows.
 *
 * The codes are ISO 3166-1 alpha-2 and are sorted. The array is a separate copy
 * on every call. Nothing throws.
 *
 * @example
 * listPostalCodeCountries().includes("IN") // true
 * listPostalCodeCountries().includes("ZZ") // false
 * @see {@link isPostalCode} Checks one postal code.
 * @see {@link listVatCountries} Lists the VAT prefixes that check knows.
 */
export function listPostalCodeCountries(): string[] {
    return Object.keys(postalCodePatternByCountry).sort();
}
