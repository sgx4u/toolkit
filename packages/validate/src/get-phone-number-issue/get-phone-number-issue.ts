import { readTextArguments } from "../utils/arguments.util.js";
import { findPhoneNumberIssue } from "../utils/phone-number.util.js";
import type {
    GetPhoneNumberIssueArgumentsType,
    PhoneNumberIssueType,
} from "./get-phone-number-issue.type.js";

/**
 * Says why text is not a telephone number, for the message beside a form
 * field.
 *
 * It reads exactly what `isPhoneNumber` reads, as the text itself or one
 * arguments object, and gives `undefined` for a number that it accepts:
 *
 * - `"empty"`: nothing was written.
 * - `"invalidCharacters"`: there is a letter or another mark that no
 *   number has, or there is no digit at all, as in `+` or `()`.
 * - `"missingCountry"`: the number has no `+`, and no `country` was given.
 * - `"unknownCountry"`: `country` is not one that is known.
 * - `"unknownCallingCode"`: no country has the digits after the `+` or
 *   after the international dialling prefix.
 * - `"tooShort"`: this is not the length of a number, and longer numbers exist.
 * - `"tooLong"`: there are more digits than any number has.
 * - `"invalidNumber"`: a number can have this many digits, and these are not
 *   one. A number that is still being typed can give this.
 *
 * Nothing throws and no input is mutated.
 *
 * @example
 * getPhoneNumberIssue({ text: "201555", country: "US" }) // "tooShort"
 * getPhoneNumberIssue({ text: "2015550123", country: "US" }) // undefined
 * getPhoneNumberIssue("2015550123") // "missingCountry"
 * @see {@link isPhoneNumber} Gives only yes or no.
 */
export function getPhoneNumberIssue(
    input: string | GetPhoneNumberIssueArgumentsType,
): PhoneNumberIssueType | undefined {
    const { text, country } =
        readTextArguments<GetPhoneNumberIssueArgumentsType>(input);

    return findPhoneNumberIssue(text, country);
}
