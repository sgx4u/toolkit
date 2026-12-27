import { gstinStateNameByCode } from "../data/gstin-state-names.data.js";
import { pinCodeStateCodes } from "../data/pin-code-state-codes.data.js";
import { readPinCode } from "../utils/read-pin-code.util.js";

/**
 * Finds the states and union territories of an Indian PIN code.
 *
 * The answer is for the first three digits, in the order of the state names.
 * A state is listed when most post offices of at least one PIN code under them
 * are in it, and so are a few places that are the smaller part of a shared PIN
 * code, such as Yanam. Most prefixes have one state; a prefix shared across a
 * border has two. Names are spelled as `parseGstin` spells them.
 *
 * A PIN is six digits that do not start with `0`, written together or as
 * `"110 001"`, with spaces around it allowed. Other text, a prefix that the
 * post office directory does not have and an Army Postal Service code give an
 * empty list. A result does not show that a post office uses the code.
 * Nothing throws.
 *
 * @example
 * getPinCodeStates("403001") // ["Goa"]
 * getPinCodeStates("605 001") // ["Puducherry", "Tamil Nadu"]
 * getPinCodeStates("900001") // []
 * @see {@link getPinCodeDistricts} Finds the districts of the whole PIN code.
 * @see {@link getPinCodeRegion} Reads the postal region and circle.
 */
export function getPinCodeStates(text: string): string[] {
    const pinCode = readPinCode(text);
    if (pinCode === undefined) return [];

    const prefix = Number(pinCode.slice(0, 3));
    const codes = pinCodeStateCodes.find(
        ([first, last]) => prefix >= first && prefix <= last,
    )?.[2];
    if (codes === undefined) return [];

    return codes.split(" ").map((code) => gstinStateNameByCode[code]!);
}
