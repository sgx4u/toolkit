import {
    createBoundaryTest,
    findWholeGraphemeMatch,
} from "../utils/grapheme-match.util.js";
import { readLocale } from "../utils/locale.util.js";
import { foldSearchText } from "../utils/search.util.js";
import type { IncludesAllArgumentsType } from "./includes-all.type.js";

/**
 * Reports whether `text` contains every string in `searches`.
 *
 * An empty `searches` list returns `true`. A match that starts or ends
 * inside a grapheme, such as `e` in `e\u0301`, is skipped. The point between
 * `\r` and `\n` still counts as a boundary. `ignoreCase` ignores case only.
 * A malformed `locale` is ignored. The `searches` list is not mutated.
 * Nothing throws.
 *
 * @example
 * includesAll({ text: "hello", searches: ["he", "lo"] }) // true
 * includesAll({ text: "hello", searches: ["he", "x"] }) // false
 * includesAll({ text: "hello", searches: [] }) // true
 * @see {@link includes} Reports whether one search appears.
 * @see {@link includesAny} Reports whether any search appears.
 */
export function includesAll({
    text,
    searches,
    ignoreCase = false,
    locale,
}: IncludesAllArgumentsType): boolean {
    const tags = readLocale(locale);
    const haystack = foldSearchText(text, ignoreCase, tags);
    const isBoundary = createBoundaryTest(text);

    return searches.every(
        (search) =>
            findWholeGraphemeMatch({
                haystack,
                search: foldSearchText(search, ignoreCase, tags),
                isBoundary,
            }) !== -1,
    );
}
