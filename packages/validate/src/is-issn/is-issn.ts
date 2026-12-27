import { passesWeightedMod11 } from "../utils/checksum.util.js";
import { stripSpaces } from "../utils/space.util.js";

/**
 * Reports whether text is an ISSN.
 *
 * The form is eight characters, and the last may be `X`. One hyphen after
 * the fourth character is optional. Spaces are ignored. The weighted sum
 * uses weights 8 through 1 and must be divisible by 11. A hyphen in any
 * other place, a failed check digit and empty text give `false`. Nothing
 * throws and no input is mutated.
 *
 * @example
 * isIssn("0378-5955") // true
 * isIssn("03785955") // true
 * isIssn("0378-5954") // false
 * @see {@link isIsbn} Checks an ISBN, which also uses a mod-11 check.
 */
export function isIssn(text: string): boolean {
    const compact = stripSpaces(text);

    return (
        /^\d{4}-?\d{3}[\dX]$/i.test(compact) &&
        passesWeightedMod11(compact.replace("-", ""))
    );
}
