import { ibanLengthByCountry } from "../data/iban-lengths.data.js";
import { toAsciiUpperCase } from "../utils/ascii-case.util.js";
import { mod97 } from "../utils/checksum.util.js";
import { stripSpaces } from "../utils/space.util.js";

/**
 * Reports whether text is an IBAN.
 *
 * Only spaces and no-break spaces (U+0020, U+00A0, U+202F) are removed and
 * letters are compared without ASCII case. The country code must be in the
 * length table and the compact text must have that length. An unknown country,
 * a wrong length, a failed checksum, check digits `00`, `01` or `99`, which are
 * never issued, and empty text give `false`. Tabs, hyphens and other whitespace
 * make the value invalid. The rearranged body must have a mod-97 remainder of
 * 1. Nothing throws and no input is mutated.
 *
 * @example
 * isIban("GB82 WEST 1234 5698 7654 32") // true
 * isIban("DE89370400440532013000") // true
 * isIban("GB82 WEST 1234 5698 7654 33") // false
 * @see {@link isBic} Checks a bank identifier code.
 * @see {@link isAbaRoutingNumber} Checks an ABA routing number.
 * @see {@link isBankCode} Checks a national bank code.
 * @see {@link isLei} Uses the same MOD 97-10 check.
 */
export function isIban(text: string): boolean {
    const compact = toAsciiUpperCase(stripSpaces(text));
    if (!/^[A-Z]{2}\d{2}[\dA-Z]+$/.test(compact)) return false;
    if (compact.length !== ibanLengthByCountry[compact.slice(0, 2)]) {
        return false;
    }

    const checkDigits = compact.slice(2, 4);
    if (checkDigits < "02" || checkDigits > "98") return false;

    return mod97(compact.slice(4) + compact.slice(0, 4)) === 1;
}
