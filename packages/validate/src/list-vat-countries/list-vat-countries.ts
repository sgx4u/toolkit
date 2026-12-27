import { vatCountryRules } from "../data/vat-countries.data.js";

/**
 * Lists the VAT prefixes `isVat` knows.
 *
 * The codes include EU member prefixes (`EL` for Greece), `GB`, `XI`, `CH` and
 * `NO`. They are sorted. The array is a separate copy on every call. Nothing
 * throws.
 *
 * @example
 * listVatCountries().includes("DE") // true
 * listVatCountries().includes("EL") // true
 * listVatCountries().includes("GR") // false
 * @see {@link isVat} Checks one VAT number.
 * @see {@link listPostalCodeCountries} Lists the countries that check knows.
 */
export function listVatCountries(): string[] {
    return vatCountryRules.map((rule) => rule.code).sort();
}
