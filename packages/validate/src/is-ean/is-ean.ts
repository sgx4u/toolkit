import {
    digitsIgnoringSpaceAndHyphen,
    passesGtin,
} from "../utils/checksum.util.js";

/**
 * Reports whether text is an EAN-8 or EAN-13 code.
 *
 * Spaces and hyphens are ignored. The check is the GTIN alternating weight:
 * from the right, the digit beside the check digit has weight 3, then the
 * weights alternate, and the check digit has weight 1. That is the same rule
 * ISBN-13 uses, so an EAN-13 starts with weight 1 and an EAN-8 starts with
 * weight 3. Other lengths, a failed check digit and empty text give `false`.
 * Nothing throws and no input is mutated.
 *
 * @example
 * isEan("4006381333931") // true
 * isEan("96385074") // true
 * isEan("4006381333932") // false
 * @see {@link isIsbn} Checks an ISBN, which uses the same GTIN weight for ISBN-13.
 * @see {@link isIsin} Checks an ISIN.
 * @see {@link isGtin} Checks GTIN-8, GTIN-12, GTIN-13 and GTIN-14.
 */
export function isEan(text: string): boolean {
    const digits = digitsIgnoringSpaceAndHyphen(text);
    if (digits === undefined) return false;
    if (digits.length !== 8 && digits.length !== 13) return false;

    return passesGtin(digits);
}
