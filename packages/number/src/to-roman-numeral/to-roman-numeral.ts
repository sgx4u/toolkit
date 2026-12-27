import { romanPairs } from "../constants/roman-pairs.constant.js";

/**
 * Writes an integer from 1 to 3999 as a Roman numeral.
 *
 * The result is uppercase standard subtractive form, so `4` is `"IV"`. A value
 * outside 1 to 3999, or one that is not an integer, gives `undefined`.
 *
 * @example
 * toRomanNumeral(4) // "IV"
 * toRomanNumeral(1994) // "MCMXCIV"
 * toRomanNumeral(0) // undefined
 * @see {@link fromRomanNumeral} Reads a standard Roman numeral.
 */
export function toRomanNumeral(value: number): string | undefined {
    if (!Number.isInteger(value) || value < 1 || value > 3999) {
        return undefined;
    }

    let remaining = value;
    let result = "";
    for (const [amount, numeral] of romanPairs) {
        while (remaining >= amount) {
            result += numeral;
            remaining -= amount;
        }
    }

    return result;
}
