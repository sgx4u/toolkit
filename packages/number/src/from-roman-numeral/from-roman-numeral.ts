import { romanPairs } from "../constants/roman-pairs.constant.js";
import { toRomanNumeral } from "../to-roman-numeral/to-roman-numeral.js";

/**
 * Reads a standard Roman numeral as an integer from 1 to 3999.
 *
 * Any letter case is accepted. Only the standard subtractive form is
 * read, so `IIII` and `IC` give `undefined`. Empty text and any other
 * text give `undefined`.
 *
 * @example
 * fromRomanNumeral("IV") // 4
 * fromRomanNumeral("mcmxciv") // 1994
 * fromRomanNumeral("IIII") // undefined
 * @see {@link toRomanNumeral} Writes a Roman numeral.
 */
export function fromRomanNumeral(text: string): number | undefined {
    // `toUpperCase` also turns the dotless `ı` into `I`, so test the letters.
    if (!/^[IVXLCDMivxlcdm]+$/.test(text)) return undefined;

    const upper = text.toUpperCase();
    let index = 0;
    let total = 0;
    for (const [amount, numeral] of romanPairs) {
        while (upper.startsWith(numeral, index)) {
            total += amount;
            index += numeral.length;
        }
    }

    // Only the standard form is written back the same.
    return toRomanNumeral(total) === upper ? total : undefined;
}
