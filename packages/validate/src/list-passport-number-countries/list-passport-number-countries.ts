import { passportPatternByCountry } from "../data/passport-patterns.data.js";

/**
 * Lists the countries `isPassportNumber` knows.
 *
 * The codes are ISO 3166-1 alpha-2 and are sorted. The array is a separate copy
 * on every call. Nothing throws.
 *
 * @example
 * listPassportNumberCountries().includes("IN") // true
 * listPassportNumberCountries().includes("ZZ") // false
 * @see {@link isPassportNumber} Checks one passport number.
 * @see {@link listLicensePlateCountries} Lists the countries that check knows.
 */
export function listPassportNumberCountries(): string[] {
    return Object.keys(passportPatternByCountry).sort();
}
