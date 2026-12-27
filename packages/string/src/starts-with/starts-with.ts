import { toCount } from "../utils/count.util.js";
import { readLocale } from "../utils/locale.util.js";
import { splitSearchParts, windowMatches } from "../utils/search.util.js";
import type { StartsWithArgumentsType } from "./starts-with.type.js";

/**
 * Reports whether `text` starts with `search` at `position`.
 *
 * `position` counts `unit`s from the start. `NaN` and a negative position are
 * `0`. An empty `search` matches, including past the end. The comparison does
 * not split a unit, so a search that is only part of a grapheme does not
 * match when `unit` is `"grapheme"`. The point between `\r` and `\n` still
 * counts as a boundary. `ignoreCase` ignores case only, so accents still
 * matter. A malformed `locale` is ignored. Nothing throws and no input is
 * mutated.
 *
 * @example
 * startsWith({ text: "hello", search: "he" }) // true
 * startsWith({ text: "hello", search: "HE", ignoreCase: true }) // true
 * startsWith({ text: "hello", search: "e", position: 1 }) // true
 * startsWith({ text: "👨‍👩‍👧‍👦", search: "👨" }) // false
 * @see {@link endsWith} Reports whether the text ends with a search.
 * @see {@link includes} Reports whether the text contains a search.
 * @see {@link ensurePrefix} Adds a prefix when it is missing.
 * @see {@link removePrefix} Removes a prefix when it is present.
 * @see {@link getLongestCommonPrefix} Reads the shared prefix of several texts.
 */
export function startsWith({
    text,
    search,
    position = 0,
    unit = "grapheme",
    ignoreCase = false,
    locale,
}: StartsWithArgumentsType): boolean {
    const tags = readLocale(locale);
    const searchParts = splitSearchParts(search, unit, ignoreCase, tags).parts;
    const { parts, firsts } = splitSearchParts(
        text,
        unit,
        ignoreCase,
        tags,
        toCount(position) + searchParts.length,
    );
    const start = toCount(position, firsts.length - 1);
    const first = firsts[start] as number;
    if (searchParts.length === 0) return true;
    if (first + searchParts.length > parts.length) return false;

    return windowMatches(parts, first, searchParts);
}
