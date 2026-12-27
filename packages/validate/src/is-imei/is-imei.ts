import {
    digitsIgnoringSpaceAndHyphen,
    passesLuhn,
} from "../utils/checksum.util.js";

/**
 * Reports whether text is an IMEI.
 *
 * Spaces and hyphens are ignored, including the published grouping
 * `35-209900-176148-1`. The compact form is 15 digits that pass the Luhn
 * check. Any other length, a failed checksum and empty text give
 * `false`. Nothing throws and no input is mutated.
 *
 * @example
 * isImei("352099001761481") // true
 * isImei("35-209900-176148-1") // true
 * isImei("35-209900-176148-2") // false
 * @see {@link isLuhn} Checks the Luhn digit without the IMEI length.
 */
export function isImei(text: string): boolean {
    const digits = digitsIgnoringSpaceAndHyphen(text);
    if (digits === undefined || digits.length !== 15) return false;

    return passesLuhn(digits);
}
