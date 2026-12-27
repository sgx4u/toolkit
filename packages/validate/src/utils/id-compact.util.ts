import { toAsciiUpperCase } from "./ascii-case.util.js";

const lookalikes: Readonly<Record<string, string>> = {
    "\u00A0": " ",
    "\u202F": " ",
    "\u00AD": "-",
    "\u2010": "-",
    "\u2011": "-",
    "\u2012": "-",
    "\u2013": "-",
    "\u2014": "-",
    "\u2212": "-",
    "\uFF0D": "-",
    "\u00B7": ".",
    "\uFF0E": ".",
    "\uFF0C": ",",
    "\uFF0F": "/",
    "\uFF3F": "_",
    "\uFF08": "(",
    "\uFF09": ")",
    "\u0660": "0",
    "\u0661": "1",
    "\u0662": "2",
    "\u0663": "3",
    "\u0664": "4",
    "\u0665": "5",
    "\u0666": "6",
    "\u0667": "7",
    "\u0668": "8",
    "\u0669": "9",
    "\u06F0": "0",
    "\u06F1": "1",
    "\u06F2": "2",
    "\u06F3": "3",
    "\u06F4": "4",
    "\u06F5": "5",
    "\u06F6": "6",
    "\u06F7": "7",
    "\u06F8": "8",
    "\u06F9": "9",
    "\uFF10": "0",
    "\uFF11": "1",
    "\uFF12": "2",
    "\uFF13": "3",
    "\uFF14": "4",
    "\uFF15": "5",
    "\uFF16": "6",
    "\uFF17": "7",
    "\uFF18": "8",
    "\uFF19": "9",
};

/**
 * Removes `separators` from `text` and upper-cases the rest.
 *
 * Look-alike dashes, stops and digits become ASCII first, matching the
 * published stdnum cleaner. ASCII letters become `A`–`Z`. `ñ` becomes `Ñ`.
 *
 * @example
 * compactId("aappv 8261k", " -") // "AAPPV8261K"
 */
export function compactId(text: string, separators: string): string {
    let compact = "";
    for (const character of text) {
        const mapped = lookalikes[character] ?? character;
        if (separators.includes(mapped)) continue;
        compact += mapped;
    }

    return toAsciiUpperCase(compact).replaceAll("ñ", "Ñ");
}

/**
 * Drops the first matching prefix from `value`.
 *
 * @example
 * stripIdPrefix("CHE123", ["CHE"]) // "123"
 */
export function stripIdPrefix(
    value: string,
    prefixes: readonly string[] | undefined,
): string {
    if (prefixes === undefined) return value;
    for (const prefix of prefixes) {
        if (value.startsWith(prefix)) return value.slice(prefix.length);
    }

    return value;
}
