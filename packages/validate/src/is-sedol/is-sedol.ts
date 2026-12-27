import { toAsciiUpperCase } from "../utils/ascii-case.util.js";
import { weightedSum } from "../utils/weighted-sum.util.js";

/**
 * Reports whether text is a SEDOL.
 *
 * The compact form is 7 characters: 6 of digits and consonants, then a
 * check digit. Vowels are not allowed. Letters are compared without ASCII
 * case. The London Stock Exchange weights 1, 3, 1, 7, 3 and 9 are applied
 * to the first six characters, and the check digit is the digit that
 * makes the sum a multiple of 10. A failed check, a wrong length, a space
 * and empty text give `false`. Nothing throws and no input is mutated.
 *
 * @example
 * isSedol("2046251") // true
 * isSedol("2588173") // true
 * isSedol("BH4HKS3") // true
 * isSedol("2046252") // false
 * @see {@link isIsin} Checks an ISIN.
 * @see {@link isCusip} Checks a CUSIP.
 * @see {@link isLei} Checks a Legal Entity Identifier.
 */
export function isSedol(text: string): boolean {
    const compact = toAsciiUpperCase(text);

    return (
        /^[\dB-DF-HJ-NP-TV-Z]{6}\d$/.test(compact) &&
        weightedSum(compact, {
            weights: [1, 3, 1, 7, 3, 9, 1],
            modulus: 10,
        }) === 0
    );
}
