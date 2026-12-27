import { toAsciiUpperCase } from "../utils/ascii-case.util.js";

const vinWeights = [8, 7, 6, 5, 4, 3, 2, 10, 0, 9, 8, 7, 6, 5, 4, 3, 2];

/** The value of a character is the last digit of its place here. */
const vinAlphabet = "0123456789.ABCDEFGH..JKLMN.P.R..STUVWXYZ";

/**
 * Reports whether text is a 17-character vehicle identification number.
 *
 * Letters are read without ASCII case, as `isBic` reads a BIC. The
 * alphabet is digits and letters except `I`, `O` and `Q`. Position 9 is
 * the check digit. The check digit is required when the first character
 * is `1` through `5` (North America) or `L` (China); elsewhere a VIN of
 * the right shape is accepted without that check. Spaces, a wrong
 * length, a forbidden letter, a failed check digit where it is required
 * and empty text give `false`. Nothing throws and no input is mutated.
 *
 * @example
 * isVin("1HGCM82633A004352") // true
 * isVin("1hgcm82633a004352") // true
 * isVin("1HGCM82633A004353") // false
 * isVin("1HGCM8263IA004352") // false
 * @see {@link isLuhn} Checks a Luhn number, a different check digit.
 */
export function isVin(text: string): boolean {
    const vin = toAsciiUpperCase(text);
    if (!/^[\dA-HJ-NPR-Z]{17}$/.test(vin)) return false;

    // North America and China require the check digit.
    return !/^[1-5L]/.test(vin) || vin.charAt(8) === vinCheckDigit(vin);
}

/** The check digit that belongs at the ninth place of `vin`. */
function vinCheckDigit(vin: string): string {
    let sum = 0;
    for (const [index, weight] of vinWeights.entries()) {
        sum += (vinAlphabet.indexOf(vin.charAt(index)) % 10) * weight;
    }

    return "0123456789X".charAt(sum % 11);
}
