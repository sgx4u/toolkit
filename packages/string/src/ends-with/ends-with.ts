import { toCount } from "../utils/count.util.js";
import { readLocale } from "../utils/locale.util.js";
import { splitSearchParts, windowMatches } from "../utils/search.util.js";
import type { EndsWithArgumentsType } from "./ends-with.type.js";

/**
 * Reports whether `text` ends with `search` at `position`.
 *
 * `position` is the end index in `unit`, like `String.prototype.endsWith`.
 * Omit it to use the full length. `NaN` and a negative position are `0`. An
 * empty `search` matches. The comparison does not split a unit. The point
 * between `\r` and `\n` still counts as a boundary. `ignoreCase` ignores case
 * only, so accents still matter. A malformed `locale` is ignored. Nothing
 * throws and no input is mutated.
 *
 * @example
 * endsWith({ text: "hello", search: "lo" }) // true
 * endsWith({ text: "hello", search: "LO", ignoreCase: true }) // true
 * endsWith({ text: "hello", search: "hell", position: 4 }) // true
 * endsWith({ text: "👨‍👩‍👧‍👦", search: "👦" }) // false
 * @see {@link startsWith} Reports whether the text starts with a search.
 * @see {@link includes} Reports whether the text contains a search.
 * @see {@link getLongestCommonSuffix} Reads the shared suffix of several texts.
 * @see {@link ensureSuffix} Adds a suffix when it is missing.
 * @see {@link removeSuffix} Removes a suffix when it is present.
 */
export function endsWith({
    text,
    search,
    position,
    unit = "grapheme",
    ignoreCase = false,
    locale,
}: EndsWithArgumentsType): boolean {
    const tags = readLocale(locale);
    const { parts, firsts } = splitSearchParts(text, unit, ignoreCase, tags);
    const searchParts = splitSearchParts(search, unit, ignoreCase, tags).parts;
    const unitCount = firsts.length - 1;
    const end =
        position === undefined ? unitCount : toCount(position, unitCount);
    const last = firsts[end] as number;
    if (searchParts.length === 0) return true;
    if (searchParts.length > last) return false;

    return windowMatches(parts, last - searchParts.length, searchParts);
}
