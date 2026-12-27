import {
    digitsIgnoringSpaceAndHyphen,
    passesLuhn,
} from "../utils/checksum.util.js";

/**
 * Reports whether text passes the Luhn check.
 *
 * Spaces and hyphens are ignored. Any other non-digit gives `false`. Text
 * with no digits, empty text and a failed checksum give `false`. Nothing
 * throws and no input is mutated.
 *
 * @example
 * isLuhn("79927398713") // true
 * isLuhn("7992 7398 713") // true
 * isLuhn("79927398710") // false
 * @see {@link isCreditCard} Checks a payment-card number, including Luhn.
 * @see {@link isImei} Checks an IMEI, which uses Luhn.
 * @see {@link isVin} Checks a VIN, which uses a different check digit.
 */
export function isLuhn(text: string): boolean {
    const digits = digitsIgnoringSpaceAndHyphen(text);
    if (digits === undefined) return false;

    return passesLuhn(digits);
}
