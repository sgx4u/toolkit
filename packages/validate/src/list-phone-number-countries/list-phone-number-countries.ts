import { phonePlanByCountry } from "../data/phone-number.data.js";

/**
 * Lists the countries `isPhoneNumber` knows.
 *
 * The codes are ISO 3166-1 alpha-2 and are sorted. Three are not official:
 * `AC` and `TA`, reserved for Ascension Island and Tristan da Cunha, and `XK`,
 * used for Kosovo. The array is a separate copy on every call. Nothing throws.
 *
 * @example
 * listPhoneNumberCountries().includes("IN") // true
 * listPhoneNumberCountries().includes("ZZ") // false
 * @see {@link isPhoneNumber} Checks one telephone number.
 * @see {@link formatPhoneNumber} Writes an accepted number in a chosen format.
 * @see {@link parsePhoneNumber} Gives the country of one number.
 */
export function listPhoneNumberCountries(): string[] {
    return Object.keys(phonePlanByCountry).sort();
}
