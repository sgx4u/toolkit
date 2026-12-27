import { readTextArguments } from "../utils/arguments.util.js";
import type { IsFqdnArgumentsType } from "./is-fqdn.type.js";

/** A label of letters in any script, combining marks, digits and inner hyphens. */
const labelPattern = /^[\p{L}\d](?:[\p{L}\p{M}\d-]{0,61}[\p{L}\p{M}\d])?$/u;
/** The same with "_" in any place. */
const underscoreLabelPattern =
    /^[\p{L}\d_](?:[\p{L}\p{M}\d_-]{0,61}[\p{L}\p{M}\d_])?$/u;
/** Two letters or more in any script, with their combining marks. */
const topLevelLabelPattern = /^(?=.{2,63}$)\p{L}\p{M}*\p{L}[\p{L}\p{M}]*$/u;
/** A top-level label written as punycode. */
const punycodeTopLevelLabelPattern = /^xn--[a-z\d-]{1,58}[a-z\d]$/i;
/** A character outside ASCII. */
const nonAsciiPattern = /[\u0080-\uffff]/;

/**
 * Reports whether text is a hostname, not a full URL.
 *
 * The call takes the text itself or one arguments object. Labels are at most 63
 * characters and the whole name is at most 253, measured in the ASCII form DNS
 * stores, so a label with letters outside ASCII is measured as its punycode. A
 * scheme, path, port, space, or at-sign is rejected. The default rules require
 * a top-level label and reject underscores, wildcards, and letters outside
 * ASCII. Empty text and any other shape give `false`. Nothing throws and no
 * input is mutated.
 *
 * @example
 * isFqdn("example.com") // true
 * isFqdn({ text: "localhost", requireTopLevelDomain: false }) // true
 * isFqdn({ text: "münchen.de", allowInternationalDomain: true }) // true
 * isFqdn("https://example.com") // false
 * @see {@link isEmail} Checks an email address.
 * @see {@link isUrl} Checks a complete URL.
 * @see {@link isTopLevelDomain} Checks an IANA top-level domain.
 */
export function isFqdn(input: string | IsFqdnArgumentsType): boolean {
    const {
        text,
        requireTopLevelDomain = true,
        allowUnderscore = false,
        allowWildcard = false,
        allowInternationalDomain = false,
    } = readTextArguments<IsFqdnArgumentsType>(input);
    if (text.length > 253) return false;
    if (!allowInternationalDomain && nonAsciiPattern.test(text)) return false;

    const hostname =
        allowWildcard && text.startsWith("*.") ? text.slice(2) : text;
    const labels = hostname.split(".");
    if (requireTopLevelDomain && labels.length < 2) return false;

    const pattern = allowUnderscore ? underscoreLabelPattern : labelPattern;
    const areLabels = labels.every((label, index) =>
        requireTopLevelDomain && index === labels.length - 1
            ? topLevelLabelPattern.test(label) ||
              punycodeTopLevelLabelPattern.test(label)
            : pattern.test(label),
    );

    return areLabels && fitsDnsLengths(labels);
}

/**
 * Reports whether the labels of a hostname fit DNS in their ASCII form: each
 * label at most 63 characters and the whole name at most 253.
 *
 * A label with a letter outside ASCII is measured as its punycode, which is
 * longer than the label as written. A label punycode cannot hold does not
 * fit. An underscore counts as one character.
 */
function fitsDnsLengths(labels: readonly string[]): boolean {
    let length = labels.length - 1;
    for (const label of labels) {
        const ascii = nonAsciiPattern.test(label)
            ? toAsciiLabel(label.replaceAll("_", "a"))
            : label;
        if (ascii === undefined || ascii.length > 63) return false;

        length += ascii.length;
    }

    return length <= 253;
}

/**
 * The ASCII form DNS stores for `label`, read from the platform URL parser,
 * or `undefined` when the parser refuses the label.
 */
function toAsciiLabel(label: string): string | undefined {
    try {
        return new URL(`http://${label}`).hostname;
    } catch {
        return undefined;
    }
}
