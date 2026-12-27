import { phoneFormatByCountry } from "../data/phone-number-format.data.js";
import { phoneCallingCodes } from "../data/phone-number.data.js";

/**
 * The region whose format rules a number uses. A small country that shares its
 * calling code and has no rules of its own uses those of the main country of
 * that code.
 */
export function findFormatRegion(callingCode: string, region: string): string {
    const own = phoneFormatByCountry[region];
    if (own !== undefined && own.formats.length > 0) return region;

    return phoneCallingCodes[callingCode]?.[0] ?? region;
}

/**
 * Puts the national prefix at the first group, as a rule such as `0$1` or
 * `($1)` says. The `$1` of the rule stands for the first group of the format,
 * which can be `$2`.
 */
export function addNationalPrefix({
    format,
    prefixRule,
}: {
    format: string;
    prefixRule: string | undefined;
}): string {
    return prefixRule === undefined
        ? format
        : format.replace(/(\$\d)/, prefixRule);
}

/** Writes the punctuation between the groups as single spaces. */
export function spaceInternationalGroups(grouped: string): string {
    return grouped.replace(/[\s\-./()[\]]+/g, " ").trim();
}
