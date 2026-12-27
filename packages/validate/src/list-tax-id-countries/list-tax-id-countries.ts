import { taxIdRulesByCountry } from "../data/tax-id.data.js";

/**
 * Lists the countries `isTaxId` knows.
 *
 * The codes are ISO 3166-1 alpha-2 and are sorted. The array is a separate copy
 * on every call. Nothing throws.
 *
 * @example
 * listTaxIdCountries().includes("IN") // true
 * listTaxIdCountries().includes("ZZ") // false
 * @see {@link isTaxId} Checks one tax identification number.
 * @see {@link listNationalIdCountries} Lists the countries that check knows.
 */
export function listTaxIdCountries(): string[] {
    return Object.keys(taxIdRulesByCountry).sort();
}
