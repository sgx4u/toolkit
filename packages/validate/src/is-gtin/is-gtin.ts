import { readTextArguments } from "../utils/arguments.util.js";
import {
    digitsIgnoringSpaceAndHyphen,
    passesGtin,
} from "../utils/checksum.util.js";
import type { IsGtinArgumentsType } from "./is-gtin.type.js";

/**
 * Reports whether text is a GTIN-8, GTIN-12, GTIN-13 or GTIN-14.
 *
 * The call takes the text itself or one arguments object. Spaces and
 * hyphens are ignored, as `isEan` ignores them. The default lengths are
 * 8, 12 (UPC-A), 13 and 14. `lengths` keeps only the lengths it names.
 * The check digit is the GTIN alternating weight `isEan` uses. Another
 * length, a failed check digit and empty text give `false`. Nothing
 * throws and no input is mutated.
 *
 * @example
 * isGtin("96385074") // true
 * isGtin("036000291452") // true
 * isGtin("4006381333931") // true
 * isGtin({ text: "4006381333931", lengths: [8] }) // false
 * @see {@link isEan} Checks EAN-8 and EAN-13, which are GTIN-8 and GTIN-13.
 * @see {@link isIsbn} Checks an ISBN, which uses the same GTIN weight for ISBN-13.
 */
export function isGtin(input: string | IsGtinArgumentsType): boolean {
    const { text, lengths = [8, 12, 13, 14] } =
        readTextArguments<IsGtinArgumentsType>(input);
    const digits = digitsIgnoringSpaceAndHyphen(text);

    return (
        digits !== undefined &&
        lengths.some((length) => length === digits.length) &&
        passesGtin(digits)
    );
}
