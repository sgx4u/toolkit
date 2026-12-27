import { toAsciiUpperCase } from "../utils/ascii-case.util.js";

/** The characters in the order of their values, 0 to 38. */
const cusipAlphabet = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ*@#";

/**
 * Reports whether text is a CUSIP.
 *
 * The compact form is 9 characters: 8 of digits, letters, `*`, `@` or
 * `#`, then a check digit. Letters are compared without ASCII case. The
 * CUSIP check doubles every second value, adds the decimal digits of a
 * product above 9, and chooses the digit that makes the sum a multiple
 * of 10. A failed check, a wrong length, a space and empty text give
 * `false`. Nothing throws and no input is mutated.
 *
 * @example
 * isCusip("037833100") // true
 * isCusip("594918104") // true
 * isCusip("02079K305") // true
 * isCusip("037833101") // false
 * @see {@link isIsin} Checks an ISIN.
 * @see {@link isSedol} Checks a SEDOL.
 * @see {@link isLei} Checks a Legal Entity Identifier.
 */
export function isCusip(text: string): boolean {
    const compact = toAsciiUpperCase(text);
    if (!/^[\dA-Z*@#]{8}\d$/.test(compact)) return false;

    let sum = 0;
    for (let index = 0; index < 9; index += 1) {
        const weight = index % 2 === 0 ? 1 : 2;
        const value = cusipAlphabet.indexOf(compact.charAt(index)) * weight;
        sum += Math.trunc(value / 10) + (value % 10);
    }

    return sum % 10 === 0;
}
