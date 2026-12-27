import { readTextArguments } from "../utils/arguments.util.js";
import { toAsciiUpperCase } from "../utils/ascii-case.util.js";
import { phonePrefixesByCallingCode } from "../data/phone-number-prefix.data.js";
import {
    phoneCallingCodes,
    phonePlanByCountry,
} from "../data/phone-number.data.js";
import { readTypedDigits } from "../utils/phone-character.util.js";
import {
    extractCallingCode,
    readPhoneNumber,
} from "../utils/phone-number.util.js";
import type { GetPartialPhoneNumberCountryArgumentsType } from "./get-partial-phone-number-country.type.js";

/** More digits than it takes to tell any two countries apart. */
const longestPrefix = 17;

/**
 * Gives the country of a telephone number while it is being typed, for the flag
 * or the country picker beside the field.
 *
 * Call it with everything typed so far, as the text itself or one arguments
 * object. The text is read as `formatPartialPhoneNumber` reads it. With a `+`,
 * the country follows from the calling code once that is complete, and from the
 * digits after it where several countries share the code. While those digits
 * fit more than one country, `country` is kept if it is one of them, else the
 * main country of the code is given, such as `"US"` for `+1`, or the first that
 * still fits. With nothing after the code, `country` is kept if it has that
 * code. A whole, valid number gives the country `parsePhoneNumber` gives, so a
 * short number of another country can show for a moment while a longer one is
 * typed. Digits that fit no country are read as far as they do fit, so the
 * answer does not say that the number is valid. Without a `+`, the answer is
 * `country` in upper case.
 *
 * @returns An ISO 3166-1 alpha-2 code, or `undefined` to leave the picker as it
 * is: for an incomplete or unknown calling code, a code of no country such as
 * `+800`, and text without a `+` when `country` is missing or unknown.
 * @example
 * getPartialPhoneNumberCountry("+44") // "GB"
 * getPartialPhoneNumberCountry("+1416") // "CA"
 * getPartialPhoneNumberCountry({ text: "+1", country: "CA" }) // "CA"
 * getPartialPhoneNumberCountry({ text: "+14", country: "GB" }) // "US"
 * getPartialPhoneNumberCountry({ text: "020 79", country: "gb" }) // "GB"
 * getPartialPhoneNumberCountry("+3") // undefined
 * @see {@link formatPartialPhoneNumber} Groups the number while it is typed.
 * @see {@link parsePhoneNumber} Reads a complete, valid number.
 */
export function getPartialPhoneNumberCountry(
    input: string | GetPartialPhoneNumberCountryArgumentsType,
): string | undefined {
    const { text, country } =
        readTextArguments<GetPartialPhoneNumberCountryArgumentsType>(input);
    const { plus, digits } = readTypedDigits(text);
    const current = readCountry(country);
    if (!plus) return current;

    const whole = readPhoneNumber(`+${digits}`, undefined);
    if (whole !== undefined) return whole.region;

    const extracted = extractCallingCode(digits);
    if (extracted === undefined) return undefined;
    const { callingCode } = extracted;
    const regions = phoneCallingCodes[callingCode];
    if (regions === undefined) return undefined;

    const rest = dropTrunkPrefix(extracted.rest, callingCode);
    const possible = rest === "" ? regions : findRegions(rest, callingCode);

    return current !== undefined && possible.includes(current)
        ? current
        : possible[0];
}

/** `country` in upper case, when the package knows it. */
function readCountry(country: string | undefined): string | undefined {
    if (country === undefined) return undefined;
    const region = toAsciiUpperCase(country);

    return phonePlanByCountry[region] === undefined ? undefined : region;
}

/**
 * The digits after a calling code without a trunk prefix typed before them, as
 * in `+44 (0)20`. A prefix that numbers of the code can start with is kept.
 */
function dropTrunkPrefix(rest: string, callingCode: string): string {
    const { np } = phonePlanByCountry[phoneCallingCodes[callingCode]![0]!]!;
    const typed =
        np !== "" &&
        rest.startsWith(np) &&
        listRegions(np, callingCode).length === 0;

    return typed ? rest.slice(np.length) : rest;
}

/**
 * The countries the digits can still belong to, main country first. Digits that
 * fit none are cut from the end until they do.
 */
function findRegions(rest: string, callingCode: string): string[] {
    let start = rest.slice(0, longestPrefix);
    let regions = listRegions(start, callingCode);
    while (regions.length === 0) {
        start = start.slice(0, -1);
        regions = listRegions(start, callingCode);
    }

    return regions;
}

/** The countries with a number that starts with `start`. */
function listRegions(start: string, callingCode: string): string[] {
    const table = phonePrefixesByCallingCode[callingCode];
    // A code without a table has one country for every number: its main one.
    if (table === undefined) return [phoneCallingCodes[callingCode]![0]!];

    return phoneCallingCodes[callingCode]!.filter((region) =>
        table[region]
            ?.split(" ")
            .some(
                (prefix) =>
                    prefix.startsWith(start) || start.startsWith(prefix),
            ),
    );
}
