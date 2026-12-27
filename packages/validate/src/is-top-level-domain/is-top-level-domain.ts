import { ianaTlds } from "../data/iana-tlds.data.js";
import { toAsciiLowerCase } from "../utils/ascii-case.util.js";

let labels: Set<string> | undefined;

/**
 * Reports whether text is an IANA top-level domain.
 *
 * The table is the IANA list. Matching ignores ASCII case. An `xn--`
 * label and the Unicode form of that label, such as `рф`, are both
 * accepted. A leading dot, a hostname with more than one label, a label
 * that is not on the list and empty text give `false`. Nothing throws
 * and no input is mutated.
 *
 * @example
 * isTopLevelDomain("com") // true
 * isTopLevelDomain("COM") // true
 * isTopLevelDomain("xn--p1ai") // true
 * isTopLevelDomain("рф") // true
 * isTopLevelDomain("example.com") // false
 * @see {@link isFqdn} Checks a hostname, whose last label may be a TLD.
 */
export function isTopLevelDomain(text: string): boolean {
    const label = readLabel(text);
    if (label === undefined) return false;

    return readLabels().has(label);
}

/** The TLD set, built on the first call. */
function readLabels(): Set<string> {
    labels ??= new Set(ianaTlds.split("\n"));

    return labels;
}

/**
 * The ASCII form of `text` as a single label, or `undefined` when it is
 * not one label.
 */
function readLabel(text: string): string | undefined {
    if (/^[\dA-Za-z-]+$/.test(text)) return toAsciiLowerCase(text);
    if (!/^[\p{L}\p{M}\p{N}-]+$/u.test(text)) return undefined;

    try {
        return new URL(`http://${text}`).hostname;
    } catch {
        return undefined;
    }
}
