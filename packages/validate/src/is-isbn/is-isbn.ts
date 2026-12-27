import { passesGtin, passesWeightedMod11 } from "../utils/checksum.util.js";
import { stripSpacesAndHyphens } from "../utils/space.util.js";

/**
 * Reports whether text is an ISBN-10 or ISBN-13.
 *
 * Hyphens and spaces are ignored. ISBN-10 may end in `X`, which has value
 * 10, and the weighted sum is divisible by 11. ISBN-13 starts with `978` or
 * `979` and uses the GTIN alternating 1 and 3 weights. Any other shape,
 * a failed check digit and empty text give `false`. Nothing throws and no
 * input is mutated.
 *
 * @example
 * isIsbn("0-306-40615-2") // true
 * isIsbn("978-0-306-40615-7") // true
 * isIsbn("978-3-16-148410-0") // true
 * isIsbn("0-306-40615-3") // false
 * @see {@link isEan} Checks an EAN, which uses the same GTIN weight.
 * @see {@link isGtin} Checks a GTIN, which uses the same check digit.
 * @see {@link isIssn} Checks an ISSN, which also uses a mod-11 check.
 * @see {@link isIsin} Checks an ISIN.
 */
export function isIsbn(text: string): boolean {
    const compact = stripSpacesAndHyphens(text);
    if (/^\d{9}[\dX]$/i.test(compact)) return passesWeightedMod11(compact);

    return /^97[89]\d{10}$/.test(compact) && passesGtin(compact);
}
