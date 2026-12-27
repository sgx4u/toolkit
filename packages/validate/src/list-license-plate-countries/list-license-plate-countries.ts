import { licensePlatePatternByCountry } from "../data/license-plate-patterns.data.js";

/**
 * Lists the countries `isLicensePlate` knows.
 *
 * The codes are ISO 3166-1 alpha-2 and are sorted. The array is a separate copy
 * on every call. Nothing throws.
 *
 * @example
 * listLicensePlateCountries().includes("IN") // true
 * listLicensePlateCountries().includes("ZZ") // false
 * @see {@link isLicensePlate} Checks one license plate.
 * @see {@link listPassportNumberCountries} Lists the countries that check knows.
 */
export function listLicensePlateCountries(): string[] {
    return Object.keys(licensePlatePatternByCountry).sort();
}
