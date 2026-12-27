import { weightedSum } from "../utils/weighted-sum.util.js";

/**
 * Reports whether text is an ABA routing number.
 *
 * The form is nine digits. The first two digits are a Federal Reserve prefix:
 * `00` through `12`, `21` through `32`, `61` through `72`, or `80`. The
 * checksum weights the digits 3, 7, 1 repeating, and the sum is divisible by
 * 10. Spaces and hyphens are rejected. A prefix outside those ranges, a failed
 * checksum, nine zeros and empty text give `false`. Nothing throws and no input
 * is mutated.
 *
 * @example
 * isAbaRoutingNumber("021000021") // true
 * isAbaRoutingNumber("011000015") // true
 * isAbaRoutingNumber("021000022") // false
 * @see {@link isIban} Checks an international bank account number.
 * @see {@link isBankCode} Checks a national bank code, including a US ABA number.
 */
export function isAbaRoutingNumber(text: string): boolean {
    // Zeros only pass the prefix and the checksum, and no bank has the number.
    return (
        /^(?:0\d|1[0-2]|2[1-9]|3[0-2]|6[1-9]|7[0-2]|80)\d{7}$/.test(text) &&
        text !== "000000000" &&
        weightedSum(text, { weights: [3, 7, 1], modulus: 10 }) === 0
    );
}
