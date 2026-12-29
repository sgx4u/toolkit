import { toAsciiUpperCase } from "../utils/ascii-case.util.js";
import {
    phoneFormatByCountry,
    phoneFormatByNonGeographicCode,
} from "../data/phone-number-format.data.js";
import type { PhoneFormatRuleType } from "../data/phone-number-format.data.js";
import { phoneLeadingByCountry } from "../data/phone-number-leading.data.js";
import {
    phoneCallingCodes,
    phonePlanByCountry,
    phonePlanByNonGeographicCode,
} from "../data/phone-number.data.js";
import type { PhonePlanType } from "../data/phone-number.data.js";
import { formatPhoneNumber } from "../format-phone-number/format-phone-number.js";
import { readTypedDigits } from "../utils/phone-character.util.js";
import {
    addNationalPrefix,
    findFormatRegion,
    spaceInternationalGroups,
} from "../utils/phone-format.util.js";
import { extractCallingCode } from "../utils/phone-number.util.js";
import type { FormatPartialPhoneNumberArgumentsType } from "./format-partial-phone-number.type.js";

/** No phone number is longer than this, so longer input is not grouped. */
const longestNumber = 17;

/**
 * Groups a telephone number while it is being typed.
 *
 * Call it with everything typed so far, on each key press. Text with a `+` is
 * grouped in international form once the calling code is complete, with a
 * trunk prefix after the code in brackets, as in `+44 (0)20`. Other text is
 * grouped as `country` writes its numbers, with or without the trunk prefix,
 * such as the `0` in `020 7946`. A whole, valid number is written as
 * `formatPhoneNumber` writes it, unless that would add or drop a digit. When
 * the text has an opening bracket and no closing one, the result does not
 * close it, so a field can be edited backwards. The digits stay ungrouped when
 * there are too few of them to pick a rule, when no rule fits, or when there
 * are more than the plan allows. The result has the same digits as the text,
 * so the number is not checked: use `isPhoneNumber` for that. Empty text gives
 * `""`.
 *
 * @example
 * formatPartialPhoneNumber({ text: "201555", country: "US" }) // "(201) 555"
 * formatPartialPhoneNumber({ text: "020794", country: "GB" }) // "020 794"
 * formatPartialPhoneNumber({ text: "+4420794" }) // "+44 20 794"
 * formatPartialPhoneNumber({ text: "20", country: "US" }) // "20"
 * @see {@link formatPhoneNumber} Writes a complete, valid number.
 * @see {@link getPartialPhoneNumberCountry} Gives the country while it is typed.
 * @see {@link isPhoneNumber} Reports whether the number is valid.
 */
export function formatPartialPhoneNumber(
    formatPartialPhoneNumberArguments: FormatPartialPhoneNumberArgumentsType,
): string {
    const { text, country } = formatPartialPhoneNumberArguments;
    const { plus, digits } = readTypedDigits(text);
    const region =
        country === undefined ? undefined : toAsciiUpperCase(country);
    const written =
        formatComplete({ plus, digits, region }) ??
        (plus
            ? formatInternational(digits)
            : formatNational({ digits, region }));

    return keepBracketOpen({ written, text });
}

/**
 * What `formatPhoneNumber` writes when the digits are a whole, valid number and
 * it writes exactly those digits. A trunk prefix it would add or drop, such as
 * the `1` of a United States number, gives `undefined`.
 */
function formatComplete({
    plus,
    digits,
    region,
}: {
    plus: boolean;
    digits: string;
    region: string | undefined;
}): string | undefined {
    const written = formatPhoneNumber(
        plus
            ? { text: `+${digits}`, format: "international" }
            : { text: digits, country: region ?? "", format: "national" },
    );
    if (written === undefined) return undefined;

    return readTypedDigits(written).digits === digits ? written : undefined;
}

/** Writes `+`, the calling code and the rest, grouped when a rule fits. */
function formatInternational(digits: string): string {
    const extracted = extractCallingCode(digits);
    if (extracted === undefined) return `+${digits}`;

    const { callingCode, rest } = extracted;
    if (rest === "") return `+${callingCode}`;

    // People write the trunk prefix in brackets, as in `+44 (0)20 7946 0958`.
    const main = phoneCallingCodes[callingCode]?.[0];
    if (main !== undefined && phonePlanByCountry[main]!.np === "0") {
        const national = rest.startsWith("0") ? rest.slice(1) : "";
        const grouped = groupInternational(callingCode, national);
        if (grouped !== undefined) return `+${callingCode} (0)${grouped}`;
    }

    return `+${callingCode} ${groupInternational(callingCode, rest) ?? rest}`;
}

/** Groups digits typed without `+` as `region` writes its numbers. */
function formatNational({
    digits,
    region,
}: {
    digits: string;
    region: string | undefined;
}): string {
    const plan = region === undefined ? undefined : phonePlanByCountry[region];
    if (region === undefined || plan === undefined) return digits;

    const mobile = groupDialledMobile({ digits, callingCode: plan.cc, region });
    if (mobile !== undefined) return mobile;

    for (const prefix of listPrefixes(plan, region)) {
        if (prefix === "" || !digits.startsWith(prefix)) continue;

        const grouped = groupDigits({
            national: digits.slice(prefix.length),
            callingCode: plan.cc,
            region,
            typedPrefix: prefix,
        });
        if (grouped !== undefined) return grouped;
    }

    return (
        groupDigits({
            national: digits,
            callingCode: plan.cc,
            region,
            typedPrefix: "",
        }) ?? digits
    );
}

/**
 * Leaves the last bracket open when the text has not closed it, so that
 * deleting a closing bracket is not undone on the next key press.
 */
function keepBracketOpen({
    written,
    text,
}: {
    written: string;
    text: string;
}): string {
    const open = Math.max(text.lastIndexOf("("), text.lastIndexOf("\uff08"));
    const close = Math.max(text.lastIndexOf(")"), text.lastIndexOf("\uff09"));

    return open > close && written.endsWith(")")
        ? written.slice(0, -1)
        : written;
}

/** Groups the digits after a calling code, when a rule fits them. */
function groupInternational(
    callingCode: string,
    national: string,
): string | undefined {
    return groupDigits({
        national,
        callingCode,
        region:
            phoneCallingCodes[callingCode] === undefined
                ? undefined
                : findRegion(callingCode, national),
        typedPrefix: undefined,
    });
}

/**
 * Groups a mobile number typed with the digits its format writes inside it.
 * Argentina dials `0`, the area code, `15` and the number, and the rule leaves
 * out the `9` that starts the national number.
 */
function groupDialledMobile({
    digits,
    callingCode,
    region,
}: {
    digits: string;
    callingCode: string;
    region: string;
}): string | undefined {
    const formatPlan =
        phoneFormatByCountry[findFormatRegion(callingCode, region)];
    for (const rule of formatPlan?.formats ?? []) {
        const inside = readOwnDigits(rule.format);
        if (inside === "") continue;

        const prefixRule = rule.npRule ?? formatPlan!.npRule;
        const prefix = readPrefixDigits(prefixRule);
        const typed = digits.slice(prefix.length);
        const area = readGroupSizes(rule, 0)![1]!;
        if (!digits.startsWith(prefix)) continue;
        if (!typed.startsWith(inside, area)) continue;

        // The left-out group is the first digit of every number of the rule.
        const national =
            rule.leading!.charAt(0) +
            typed.slice(0, area) +
            typed.slice(area + inside.length);
        const sizes = readGroupSizes(rule, national.length);
        if (sizes === undefined || !matchesStart(national, rule.leading)) {
            continue;
        }

        const format = addNationalPrefix({ format: rule.format, prefixRule });

        return fillGroups({ format, sizes, digits });
    }

    return undefined;
}

/**
 * The trunk prefixes a number of `region` can be typed with, longest first.
 * Belarus dials `80` before most numbers and `8` before the others.
 */
function listPrefixes(plan: PhonePlanType, region: string): string[] {
    const formatPlan = phoneFormatByCountry[findFormatRegion(plan.cc, region)];
    const rules = [formatPlan, ...(formatPlan?.formats ?? [])];
    const written = rules.map((rule) => readPrefixDigits(rule?.npRule));

    return [...new Set([...written, plan.np])].sort(
        (first, second) => second.length - first.length,
    );
}

/**
 * Groups a national number that may be incomplete, or gives `undefined` when
 * no rule fits. `typedPrefix` is the trunk prefix the person typed, `""` when
 * they typed none, and `undefined` for the international form.
 */
function groupDigits({
    national,
    callingCode,
    region,
    typedPrefix,
}: {
    national: string;
    callingCode: string;
    region: string | undefined;
    typedPrefix: string | undefined;
}): string | undefined {
    if (national.length < 3 || national.length > longestNumber)
        return undefined;

    const key =
        region === undefined
            ? undefined
            : findFormatRegion(callingCode, region);
    const formatPlan =
        key === undefined
            ? phoneFormatByNonGeographicCode[callingCode]
            : phoneFormatByCountry[key];
    const lengths =
        region === undefined
            ? phonePlanByNonGeographicCode[callingCode]!.lengths
            : phonePlanByCountry[region]!.lengths;
    if (formatPlan === undefined || national.length > Math.max(...lengths)) {
        return undefined;
    }

    const chosen =
        (lengths.includes(national.length)
            ? findCompleteRule(formatPlan.formats, national)
            : undefined) ??
        findStartedRule({ rules: formatPlan.formats, key, national });
    if (chosen === undefined) return undefined;

    const format = writeFormat({
        rule: chosen.rule,
        prefixRule: chosen.rule.npRule ?? formatPlan.npRule,
        typedPrefix,
    });
    if (format === undefined) return undefined;

    const grouped = fillGroups({
        format,
        sizes: chosen.sizes,
        digits: (typedPrefix ?? "") + national,
    });

    return typedPrefix === undefined
        ? spaceInternationalGroups(grouped)
        : grouped;
}

/** The region of a calling code whose plan fits the digits typed so far. */
function findRegion(callingCode: string, national: string): string {
    const regions = phoneCallingCodes[callingCode]!;
    const found = regions.find((region) => {
        const { leading } = phonePlanByCountry[region]!;

        return leading !== "" && matchesStart(national, leading);
    });

    return found ?? regions[0]!;
}

/** The digits a format writes besides its groups, such as `"15"`. */
function readOwnDigits(format: string): string {
    return format.replace(/\$\d/g, "").replace(/\D/g, "");
}

/** The digits a prefix rule writes, such as `"0"` for `(0$1)`. */
function readPrefixDigits(prefixRule = ""): string {
    return prefixRule.replace("$1", "").replace(/\D/g, "");
}

/**
 * The most digits each group of a rule holds, or `undefined` when the rule
 * cannot hold `length` digits.
 */
function readGroupSizes(
    rule: PhoneFormatRuleType,
    length: number,
): number[] | undefined {
    const match = new RegExp(`^(?:${rule.pattern})`).exec(
        "9".repeat(longestNumber),
    );
    if (match === null || match[0].length < length) return undefined;

    return match.slice(1).map((group) => group.length);
}

/** Whether `national` starts as `pattern` says. No pattern fits every number. */
function matchesStart(national: string, pattern = ""): boolean {
    return new RegExp(`^(?:${pattern})`).test(national);
}

/**
 * Puts the typed digits into the groups and cuts what is left of the format.
 * A digit the format writes itself is one of the typed digits.
 */
function fillGroups({
    format,
    sizes,
    digits,
}: {
    format: string;
    sizes: number[];
    digits: string;
}): string {
    const template = format.replace(/\$(\d)|\d/g, (_, group?: string) =>
        group === undefined ? "#" : "#".repeat(sizes[Number(group) - 1] ?? 0),
    );
    let result = "";
    let used = 0;
    let end = 0;
    for (; end < template.length && used < digits.length; end += 1) {
        const character = template.charAt(end);
        if (character !== "#") {
            result += character;
            continue;
        }

        result += digits.charAt(used);
        used += 1;
    }

    if (template.charAt(end) === ")") return `${result})`;

    // A bracket that is not closed yet is left out.
    return result.replace(/\(([^()]*)$/, "$1");
}

/** A format rule and the digits each of its groups holds. */
type ChosenRuleType = {
    rule: PhoneFormatRuleType;
    sizes: number[];
};

/** The rule `formatPhoneNumber` would take, when the number is complete. */
function findCompleteRule(
    rules: PhoneFormatRuleType[],
    national: string,
): ChosenRuleType | undefined {
    for (const rule of rules) {
        if (!matchesStart(national, rule.leading)) continue;
        const match = new RegExp(`^(?:${rule.pattern})$`).exec(national);
        if (match === null) continue;

        return { rule, sizes: match.slice(1).map((group) => group.length) };
    }

    return undefined;
}

/**
 * The first rule whose numbers start as these digits do and that has room for
 * them. `key` names the region the rules belong to.
 */
function findStartedRule({
    rules,
    key,
    national,
}: {
    rules: PhoneFormatRuleType[];
    key: string | undefined;
    national: string;
}): ChosenRuleType | undefined {
    const earlier = key === undefined ? undefined : phoneLeadingByCountry[key];
    for (const [index, rule] of rules.entries()) {
        const leading = earlier?.[index]?.[national.length - 3] ?? rule.leading;
        if (!matchesStart(national, leading)) continue;
        const sizes = readGroupSizes(rule, national.length);
        if (sizes !== undefined) return { rule, sizes };
    }

    return undefined;
}

/**
 * The format of a rule with the national prefix where one belongs, or
 * `undefined` when the rule writes another prefix than the one typed.
 */
function writeFormat({
    rule,
    prefixRule,
    typedPrefix,
}: {
    rule: PhoneFormatRuleType;
    prefixRule: string | undefined;
    typedPrefix: string | undefined;
}): string | undefined {
    if (typedPrefix === undefined) return rule.intlFormat ?? rule.format;
    // A format with digits of its own would add them and drop the first group.
    if (readOwnDigits(rule.format) !== "") {
        return typedPrefix === "" ? rule.intlFormat : undefined;
    }

    // A prefix rule with digits of its own, such as `0$1`, writes the prefix.
    const written = readPrefixDigits(prefixRule);
    if (typedPrefix === "") {
        return written === ""
            ? addNationalPrefix({ format: rule.format, prefixRule })
            : rule.format;
    }
    if (written !== "" && written !== typedPrefix) return undefined;

    const format = addNationalPrefix({ format: rule.format, prefixRule });

    return written === "" ? `${typedPrefix} ${format}` : format;
}
