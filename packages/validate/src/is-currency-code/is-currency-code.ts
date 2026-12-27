import { iso4217Codes } from "../data/iso-4217.data.js";
import { toAsciiUpperCase } from "../utils/ascii-case.util.js";

let codes: Set<string> | undefined;

/**
 * Reports whether text is an ISO 4217 currency code.
 *
 * The table is the current alphabetic codes, including funds, metals such
 * as `XAU`, and the X-codes `XXX` and `XTS`. Matching ignores ASCII case.
 * A withdrawn code such as `DEM`, the unofficial `CNH`, a numeric code
 * and empty text give `false`. The table is shipped with the package, so
 * the answer does not depend on the runtime's `Intl` data. Nothing
 * throws and no input is mutated.
 *
 * @example
 * isCurrencyCode("USD") // true
 * isCurrencyCode("eur") // true
 * isCurrencyCode("XAU") // true
 * isCurrencyCode("DEM") // false
 * @see {@link isCountryCode} Checks an ISO 3166-1 country code.
 */
export function isCurrencyCode(text: string): boolean {
    codes ??= new Set(iso4217Codes.match(/.../g));

    return codes.has(toAsciiUpperCase(text));
}
