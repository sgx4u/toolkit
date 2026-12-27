/**
 * What a number format shows: a calendar date, a time of day, a length of
 * time, or a plain number.
 */
export type NumberFormatKindType = "date" | "clock" | "elapsed" | "number";

/**
 * Keeps of the first section of a format code, which a `;` ends, only the
 * characters that have a meaning: quoted text, a character after `\`, `_` or
 * `*`, and brackets other than `[h]`, `[m]` and `[s]` are left out. An unclosed
 * quote or bracket gives `""`.
 */
export function readFirstSection(code: string): string {
    let section = "";
    for (let index = 0; index < code.length; index += 1) {
        const character = code.charAt(index);
        if (character === ";") break;
        if (character === '"') {
            index = code.indexOf('"', index + 1);
            if (index === -1) return "";
        } else if (character === "[") {
            const end = code.indexOf("]", index + 1);
            if (end === -1) return "";
            const bracket = code.slice(index, end + 1);
            if (/^\[(?:h+|m+|s+)\]$/i.test(bracket)) section += bracket;
            index = end;
        } else if (/[\\_*]/.test(character)) {
            index += 1;
        } else {
            section += character;
        }
    }

    return section;
}

/** What a custom format code shows, judged by its first section. */
export function classifyNumberFormat(code: string): NumberFormatKindType {
    // The letters of `General` are not codes.
    const section = readFirstSection(code).replace(/general/i, "");
    // Only an elapsed bracket is left in a section.
    if (section.includes("[")) return "elapsed";
    // Excel takes no digit placeholder beside a date or time code, save for the
    // fraction of a second, so `0 days` or `0 kg` of another writer is a number.
    if (/[0#]/.test(section.replace(/\.0+/g, ""))) return "number";
    // With `y` and `d`: the weekday `aaa`, the Buddhist year `b` and the era
    // `e` and `g`.
    if (/[ydbeg]|a{3}/i.test(section)) return "date";
    if (/[hs]/i.test(section)) return "clock";

    return /m/i.test(section) ? "date" : "number";
}
