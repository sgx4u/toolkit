import {
    forbiddenControls,
    forbiddenPunctuation,
    maximumNameLength,
} from "../constants/spreadsheet.constant.js";
import { toNameKey } from "../utils/sheet-name.util.js";

/** The length of the shortest number after a name, ` (2)`. */
const shortestSuffixLength = 4;

/**
 * Turns any texts into sheet names that `createSpreadsheet` takes, all
 * different and in the same order.
 *
 * Each of `/ \ ? * : [ ]` becomes `-`, and a control character U+0000 to
 * U+001F, U+FFFE, U+FFFF or a lone surrogate becomes a space. Spaces and `'`
 * are trimmed from both ends, and the name is cut to 31 characters without
 * splitting a surrogate pair, then trimmed again. A text with nothing to show
 * is named `Sheet`.
 *
 * A name that an earlier one has, as Excel compares names, gets ` (2)`, ` (3)`
 * and so on, and is cut further to stay within 31 characters. So does
 * `History`, which Excel keeps for itself. A number is passed over when another
 * text of the list is that name already.
 *
 * @returns One name per text.
 *
 * @example
 * createSheetNames(["Q1/Q2", "Pune", "pune", ""]);
 * // ["Q1-Q2", "Pune", "pune (2)", "Sheet"]
 *
 * @example
 * createSheetNames(["a", "a", "a (2)"]);
 * // ["a", "a (3)", "a (2)"]
 *
 * @see {@link createSpreadsheet} Writes the sheets.
 */
export function createSheetNames(names: readonly string[]): string[] {
    const bases = names.map(toBaseName);
    const originals = new Set(bases.map(toNameKey));
    const used = new Set([toNameKey("History")]);
    // Names that start alike share their numbered names, so the search goes on
    // where it stopped and does not grow with the square of the list.
    const nextNumbers = new Map<string, number>();

    return bases.map((base) => {
        let name = base;
        let key = toNameKey(name);
        if (used.has(key)) {
            const start = toNameKey(
                cutName(base, maximumNameLength - shortestSuffixLength),
            );
            let number = nextNumbers.get(start) ?? 2;
            do {
                const suffix = ` (${number})`;
                name = `${cutName(base, maximumNameLength - suffix.length)}${suffix}`;
                key = toNameKey(name);
                number += 1;
            } while (used.has(key) || originals.has(key));

            nextNumbers.set(start, number);
        }

        used.add(key);

        return name;
    });
}

/** A text as a sheet name that may still be used already. */
function toBaseName(text: string): string {
    const name = cutName(
        text
            .replace(new RegExp(forbiddenPunctuation, "gu"), "-")
            .replace(new RegExp(forbiddenControls, "gu"), " "),
        maximumNameLength,
    );

    // Invisible characters alone show as an empty tab.
    return toNameKey(name).trim() === "" ? "Sheet" : name;
}

/** A name trimmed and cut to a length, a surrogate pair kept whole. */
function cutName(name: string, length: number): string {
    const trimmed = trimName(name);
    if (trimmed.length <= length) return trimmed;
    const isSplit = /[\uD800-\uDBFF]/.test(trimmed.charAt(length - 1));

    return trimName(trimmed.slice(0, isSplit ? length - 1 : length));
}

/** A name without spaces and `'` at its ends. */
function trimName(name: string): string {
    // A loop, as `[\s']+$` takes the square of a long run inside the text.
    const outer = /[\s']/;
    let start = 0;
    let end = name.length;
    while (start < end && outer.test(name.charAt(start))) start += 1;
    while (end > start && outer.test(name.charAt(end - 1))) end -= 1;

    return name.slice(start, end);
}
