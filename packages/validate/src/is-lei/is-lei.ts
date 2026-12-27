import { toAsciiUpperCase } from "../utils/ascii-case.util.js";
import { mod97 } from "../utils/checksum.util.js";

/**
 * Reports whether text is a Legal Entity Identifier.
 *
 * The compact form is 20 characters: 18 digits or letters, then 2 check
 * digits. Letters are compared without ASCII case. The ISO 7064 MOD 97-10
 * check used by IBAN must give 1. Spaces, a failed check, a wrong length
 * and empty text give `false`. Nothing throws and no input is mutated.
 *
 * @example
 * isLei("HWUPKR0MPOU8FGXBT394") // true
 * isLei("INR2EJN1ERAN0W5ZP974") // true
 * isLei("hwupkr0mpou8fgxbt394") // true
 * isLei("HWUPKR0MPOU8FGXBT395") // false
 * @see {@link isIban} Uses the same MOD 97-10 check.
 * @see {@link isIsin} Checks an ISIN.
 * @see {@link isCusip} Checks a CUSIP.
 * @see {@link isSedol} Checks a SEDOL.
 */
export function isLei(text: string): boolean {
    const compact = toAsciiUpperCase(text);

    return /^[\dA-Z]{18}\d{2}$/.test(compact) && mod97(compact) === 1;
}
