import { bankCodePatternByCountry } from "../data/bank-code-patterns.data.js";

/**
 * Lists the countries `isBankCode` knows.
 *
 * The codes are ISO 3166-1 alpha-2 and are sorted. The array is a separate copy
 * on every call. The known shapes are: `AT` 5 digits, `AU` 6 digits or
 * `123-456`, `BE` 3 digits, `BR` 3 digits, `CA` `XXXXX-YYY` or `0YYYXXXXX`,
 * `CH` 3 to 5 digits, `CN` 12 digits with a check digit, `CZ` 4 digits, `DE` 8
 * digits, `DK` 4 digits, `ES` 4 digits, `FI` 1 to 4 digits by prefix, `FR` 5 or
 * 10 digits, `GB` 6 digits or `12-34-56`, `GR` 7 digits, `HK` 3 digits, `IE` 6
 * digits or `12-34-56`, `IN` IFSC, `IT` 5 or 10 digits, `JP` 4 or 7 digits,
 * `KR` 3 digits, `MX` 3 digits, `NL` 4 letters, `NO` 4 digits, `NZ` 6 digits,
 * `PL` 8 digits with a check digit, `PT` 4 digits, `RU` 9 digits, `SE` 4 digits
 * or 5 digits starting with 8, `SG` 4 or 7 digits, `SK` 4 digits, `TH` 3
 * digits, `TW` 3 or 7 digits, `US` ABA, `ZA` 6 digits. Nothing throws.
 *
 * @example
 * listBankCodeCountries().includes("GB") // true
 * listBankCodeCountries().includes("ZZ") // false
 * @see {@link isBankCode} Checks one national bank code.
 * @see {@link listPostalCodeCountries} Lists the countries that check knows.
 */
export function listBankCodeCountries(): string[] {
    return Object.keys(bankCodePatternByCountry).sort();
}
