import { toAsciiUpperCase } from "../utils/ascii-case.util.js";
import { expandLetters, passesLuhn } from "../utils/checksum.util.js";
import { stripSpaces } from "../utils/space.util.js";

/**
 * Reports whether text is an ISIN.
 *
 * The compact form is 12 characters: a two-letter country prefix, a
 * nine-character alphanumeric identifier and a check digit. Spaces are
 * ignored. Letters expand to digits `A` = 10 through `Z` = 35, and the
 * result must pass Luhn. The prefix is checked as two letters, not
 * against a country table, so `XS` is accepted. A failed check digit
 * and empty text give `false`. Nothing throws and no input is mutated.
 *
 * @example
 * isIsin("US0378331005") // true
 * isIsin("AU0000XVGZA3") // true
 * isIsin("US0378331004") // false
 * @see {@link isIsbn} Checks an ISBN.
 * @see {@link isEan} Checks an EAN.
 * @see {@link isCusip} Checks a CUSIP.
 * @see {@link isSedol} Checks a SEDOL.
 * @see {@link isLei} Checks a Legal Entity Identifier.
 */
export function isIsin(text: string): boolean {
    const compact = toAsciiUpperCase(stripSpaces(text));

    return (
        /^[A-Z]{2}[\dA-Z]{9}\d$/.test(compact) &&
        passesLuhn(expandLetters(compact))
    );
}
