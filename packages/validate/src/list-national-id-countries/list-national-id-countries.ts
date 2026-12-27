import { nationalIdRulesByCountry } from "../data/national-id.data.js";

/**
 * Lists the countries `isNationalId` knows.
 *
 * The codes are ISO 3166-1 alpha-2 and are sorted. The array is a separate copy
 * on every call. Nothing throws.
 *
 * @example
 * listNationalIdCountries().includes("IN") // true
 * listNationalIdCountries().includes("ZZ") // false
 * @see {@link isNationalId} Checks one national identity number.
 * @see {@link listTaxIdCountries} Lists the countries that check knows.
 */
export function listNationalIdCountries(): string[] {
    return Object.keys(nationalIdRulesByCountry).sort();
}
