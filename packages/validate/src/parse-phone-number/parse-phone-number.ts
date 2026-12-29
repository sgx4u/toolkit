import {
    phoneTypeLettersByCountry,
    phoneTypeLettersByNonGeographicCode,
} from "../data/phone-number-type.data.js";
import {
    phonePlanByCountry,
    phonePlanByNonGeographicCode,
} from "../data/phone-number.data.js";
import { readTextArguments } from "../utils/arguments.util.js";
import {
    matchesEntirely,
    readPhoneNumber,
} from "../utils/phone-number.util.js";
import type { ReadPhoneNumberType } from "../utils/phone-number.util.js";
import type {
    ParsedPhoneNumberType,
    ParsePhoneNumberArgumentsType,
    PhoneNumberKindType,
} from "./parse-phone-number.type.js";

/** Letters of the data for the kinds that win over fixed line and mobile. */
const specialKinds: readonly (readonly [string, PhoneNumberKindType])[] = [
    ["p", "premiumRate"],
    ["t", "tollFree"],
    ["s", "sharedCost"],
    ["i", "voip"],
    ["n", "personalNumber"],
    ["g", "pager"],
    ["u", "uan"],
    ["v", "voicemail"],
];

/**
 * Splits a telephone number into its country, calling code, national number
 * and line type.
 *
 * It reads exactly what `isPhoneNumber` accepts, as the text itself or one
 * arguments object. The type comes from the numbering plan, so it says what the
 * number was set aside for, not what is connected to it today. A number moved
 * from one kind of operator to another keeps the type of its digits.
 *
 * @returns The parts, or `undefined` when `isPhoneNumber` does not accept the text.
 * @example
 * parsePhoneNumber("+44 7400 123456") // { country: "GB", callingCode: "44", nationalNumber: "7400123456", type: "mobile" }
 * parsePhoneNumber({ text: "(416) 555-0123", country: "US" })?.country // "CA"
 * parsePhoneNumber("+800 1234 5678")?.country // undefined
 * parsePhoneNumber("2015550123") // undefined
 * @see {@link isPhoneNumber} Reports whether the text is accepted.
 * @see {@link getPartialPhoneNumberCountry} Gives the country while it is typed.
 * @see {@link formatPhoneNumber} Writes an accepted number in a chosen format.
 */
export function parsePhoneNumber(
    input: string | ParsePhoneNumberArgumentsType,
): ParsedPhoneNumberType | undefined {
    const { text, country } =
        readTextArguments<ParsePhoneNumberArgumentsType>(input);
    const number = readPhoneNumber(text, country);
    if (number === undefined) return undefined;

    return {
        country: number.region,
        callingCode: number.callingCode,
        nationalNumber: number.national,
        type: findKind(number),
    };
}

/** The line type of an accepted number, from the patterns it matches. */
function findKind({
    callingCode,
    national,
    region,
}: ReadPhoneNumberType): PhoneNumberKindType {
    const plan =
        region === undefined
            ? phonePlanByNonGeographicCode[callingCode]!
            : phonePlanByCountry[region]!;
    const letters =
        region === undefined
            ? phoneTypeLettersByNonGeographicCode[callingCode]!
            : phoneTypeLettersByCountry[region]!;
    let matched = "";
    plan.types.forEach(([pattern, lengths], index) => {
        if (lengths !== undefined && !lengths.includes(national.length)) return;
        if (matchesEntirely(national, pattern))
            matched += letters.charAt(index);
    });

    const special = specialKinds.find(([letter]) => matched.includes(letter));
    if (special !== undefined) return special[1];
    if (matched.includes("b")) return "fixedLineOrMobile";
    if (!matched.includes("f")) return "mobile";

    return matched.includes("m") ? "fixedLineOrMobile" : "fixedLine";
}
