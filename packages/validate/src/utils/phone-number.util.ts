import { toAsciiUpperCase } from "./ascii-case.util.js";
import {
    phoneCallingCodes,
    phonePlanByCountry,
    phonePlanByNonGeographicCode,
} from "../data/phone-number.data.js";
import type { PhonePlanType } from "../data/phone-number.data.js";
import type { PhoneNumberIssueType } from "../get-phone-number-issue/get-phone-number-issue.type.js";
import { readPhoneCharacter } from "./phone-character.util.js";

/** The compiled patterns of the plans, by the pattern as the data holds it. */
const wholePatterns = new Map<string, RegExp>();
const startPatterns = new Map<string, RegExp>();

/** A telephone number `isPhoneNumber` accepts, split for formatting. */
export type ReadPhoneNumberType = {
    callingCode: string;
    national: string;
    region: string | undefined;
};

/**
 * Reads `text` with the same rules as `isPhoneNumber`.
 *
 * Empty text, text longer than 250 characters, an unknown country and a
 * number that `isPhoneNumber` would reject give `undefined`.
 */
export function readPhoneNumber(
    text: string,
    country: string | undefined,
): ReadPhoneNumberType | undefined {
    const split = splitText(text, country);

    return typeof split === "string" ? undefined : matchPhoneNumber(split);
}

/**
 * Says why `readPhoneNumber` gives nothing for `text`, or `undefined` when it
 * gives a number.
 */
export function findPhoneNumberIssue(
    text: string,
    country: string | undefined,
): PhoneNumberIssueType | undefined {
    const split = splitText(text, country);
    if (typeof split === "string") return split;
    if (matchPhoneNumber(split) !== undefined) return undefined;

    const { callingCode, digits, plan } = split;
    const lengths = (phoneCallingCodes[callingCode] ?? [])
        .flatMap((region) => phonePlanByCountry[region]!.lengths)
        .concat(plan.lengths);
    const { length } = stripNationalPrefix(digits, plan);
    if (length > Math.max(...lengths)) return "tooLong";

    return lengths.includes(length) ? "invalidNumber" : "tooShort";
}

/** A number split into its calling code and the digits after it. */
type SplitPhoneNumberType = {
    callingCode: string;
    /** The national number, which may still have a national prefix. */
    digits: string;
    /** The plan whose national prefix `digits` may have. */
    plan: PhonePlanType;
    /** The country the number was read in, when it is written without a calling code. */
    region: string | undefined;
};

/** Splits `text`, or says why that is not possible. */
function splitText(
    text: string,
    country: string | undefined,
): SplitPhoneNumberType | PhoneNumberIssueType {
    if (text.trim() === "") return "empty";
    if (text.length > 250) return "tooLong";

    const parsed = readPhoneDigits(text);
    if (parsed === undefined) return "invalidCharacters";

    const region =
        country === undefined ? undefined : toAsciiUpperCase(country);
    const plan = region === undefined ? undefined : phonePlanByCountry[region];
    if (region !== undefined && plan === undefined) return "unknownCountry";
    if (parsed.plus) {
        return splitInternational(parsed.digits) ?? "unknownCallingCode";
    }
    if (region === undefined || plan === undefined) return "missingCountry";

    const { digits } = parsed;
    const prefix = plan.idd === "" ? null : startPattern(plan.idd).exec(digits);
    const rest = prefix === null ? "" : digits.slice(prefix[0].length);
    if (rest !== "" && !rest.startsWith("0")) {
        return splitInternational(rest) ?? "unknownCallingCode";
    }

    return (
        (hasCallingCode(digits, plan) && splitInternational(digits)) || {
            callingCode: plan.cc,
            digits,
            plan,
            region,
        }
    );
}

/** Reads `+` and digits, ignoring common punctuation. Other characters fail. */
function readPhoneDigits(
    text: string,
): { plus: boolean; digits: string } | undefined {
    let plus = false;
    let digits = "";
    for (let index = 0; index < text.length; index += 1) {
        const character = readPhoneCharacter(text, index);
        if (character === " ") continue;
        if (character === undefined) return undefined;
        if (character === "+") {
            if (plus || digits !== "") return undefined;
            plus = true;
            continue;
        }

        digits += character;
    }

    return digits === "" ? undefined : { plus, digits };
}

/** The number when the digits are valid in a region of its calling code. */
function matchPhoneNumber({
    callingCode,
    digits,
    plan,
    region,
}: SplitPhoneNumberType): ReadPhoneNumberType | undefined {
    const national = extractNationalNumber(digits, plan);
    if (!isPossibleLength(national, plan)) return undefined;

    const regions = phoneCallingCodes[callingCode];
    const matched =
        regions && (findRegion(regions, national) ?? region ?? regions[0]!);

    return matchesPlan(
        national,
        matched === undefined ? plan : phonePlanByCountry[matched]!,
    )
        ? { callingCode, national, region: matched }
        : undefined;
}

/** Splits digits that start with a calling code. */
function splitInternational(digits: string): SplitPhoneNumberType | undefined {
    const extracted = extractCallingCode(digits);
    if (extracted === undefined) return undefined;

    const { callingCode, rest } = extracted;
    const mainRegion = phoneCallingCodes[callingCode]?.[0];

    return {
        callingCode,
        digits: rest,
        plan:
            mainRegion === undefined
                ? phonePlanByNonGeographicCode[callingCode]!
                : phonePlanByCountry[mainRegion]!,
        region: undefined,
    };
}

/** `pattern` tied to the start of the text. */
function startPattern(pattern: string): RegExp {
    let compiled = startPatterns.get(pattern);
    if (compiled === undefined) {
        compiled = new RegExp(`^(?:${pattern})`);
        startPatterns.set(pattern, compiled);
    }

    return compiled;
}

/**
 * Whether digits without `+` start with the calling code of `plan`: they do
 * when only what follows it is a number, or when they are too long without it.
 */
function hasCallingCode(digits: string, plan: PhonePlanType): boolean {
    if (!digits.startsWith(plan.cc)) return false;

    const whole = extractNationalNumber(digits, plan);
    if (whole.length > plan.lengths.at(-1)!) return true;

    return (
        !matchesEntirely(whole, plan.pattern) &&
        matchesEntirely(
            extractNationalNumber(digits.slice(plan.cc.length), plan),
            plan.pattern,
        )
    );
}

/** The calling code at the start of international digits, and what follows it. */
export function extractCallingCode(
    digits: string,
): { callingCode: string; rest: string } | undefined {
    for (let length = 1; length <= 3 && length <= digits.length; length += 1) {
        const callingCode = digits.slice(0, length);
        if (
            phoneCallingCodes[callingCode] !== undefined ||
            phonePlanByNonGeographicCode[callingCode] !== undefined
        ) {
            return { callingCode, rest: digits.slice(length) };
        }
    }

    return undefined;
}

/** Strips a national prefix or applies a transform rule when that leaves a possible number. */
function extractNationalNumber(digits: string, plan: PhonePlanType): string {
    const stripped = stripNationalPrefix(digits, plan);
    const isNumberOnlyWhole =
        matchesEntirely(digits, plan.pattern) &&
        !matchesEntirely(stripped, plan.pattern);

    return isNumberOnlyWhole || !isPossibleLength(stripped, plan)
        ? digits
        : stripped;
}

/** Removes or rewrites a national prefix according to the plan. */
function stripNationalPrefix(digits: string, plan: PhonePlanType): string {
    const prefix = plan.npfp || plan.np;
    if (prefix === "") return digits;

    const pattern = startPattern(prefix);
    const match = pattern.exec(digits);
    if (match === null) return digits;

    const hasGroup = match.length > 1 && match.at(-1) !== undefined;

    return plan.nptr !== "" && hasGroup
        ? digits.replace(pattern, plan.nptr)
        : digits.slice(match[0].length);
}

/** Whether `national` has a possible length in this plan or a sibling region. */
function isPossibleLength(national: string, plan: PhonePlanType): boolean {
    const { length } = national;

    return (
        plan.lengths.includes(length) ||
        (phoneCallingCodes[plan.cc]?.some((region) =>
            phonePlanByCountry[region]!.lengths.includes(length),
        ) ??
            false)
    );
}

/**
 * The first of the regions that share a calling code whose leading digits, or
 * else whose numbers, fit `national`. A region with a code of its own is not
 * checked.
 */
function findRegion(
    regions: readonly string[],
    national: string,
): string | undefined {
    if (regions.length === 1) return regions[0];

    return regions.find((region) => {
        const plan = phonePlanByCountry[region]!;

        return plan.leading === ""
            ? matchesPlan(national, plan)
            : startPattern(plan.leading).test(national);
    });
}

/** Whether `national` matches the general pattern and one type pattern. */
function matchesPlan(national: string, plan: PhonePlanType): boolean {
    return (
        matchesEntirely(national, plan.pattern) &&
        plan.types.some(
            ([pattern, lengths]) =>
                (lengths === undefined || lengths.includes(national.length)) &&
                matchesEntirely(national, pattern),
        )
    );
}

/** Whether `text` matches `pattern` from start to end. */
export function matchesEntirely(text: string, pattern: string): boolean {
    let compiled = wholePatterns.get(pattern);
    if (compiled === undefined) {
        compiled = new RegExp(`^(?:${pattern})$`);
        wholePatterns.set(pattern, compiled);
    }

    return compiled.test(text);
}
