import {
    createBoundaryTest,
    findWholeGraphemeMatch,
} from "../utils/grapheme-match.util.js";
import { readLocale } from "../utils/locale.util.js";
import { foldSearchText } from "../utils/search.util.js";
import type { IncludesAnyArgumentsType } from "./includes-any.type.js";

/**
 * Reports whether `text` contains any string in `searches`.
 *
 * An empty `searches` list returns `false`. A match that starts or ends
 * inside a grapheme, such as `e` in `e\u0301`, is skipped. The point between
 * `\r` and `\n` still counts as a boundary. `ignoreCase` ignores case only.
 * A malformed `locale` is ignored. The `searches` list is not mutated.
 * Nothing throws.
 *
 * @example
 * includesAny({ text: "hello", searches: ["x", "ell"] }) // true
 * includesAny({ text: "hello", searches: [] }) // false
 * includesAny({ text: "hello", searches: ["x", "y"] }) // false
 * @see {@link includes} Reports whether one search appears.
 * @see {@link includesAll} Reports whether every search appears.
 */
export function includesAny({
    text,
    searches,
    ignoreCase = false,
    locale,
}: IncludesAnyArgumentsType): boolean {
    const tags = readLocale(locale);
    const haystack = foldSearchText(text, ignoreCase, tags);
    const isBoundary = createBoundaryTest(text);

    return searches.some(
        (search) =>
            findWholeGraphemeMatch({
                haystack,
                search: foldSearchText(search, ignoreCase, tags),
                isBoundary,
            }) !== -1,
    );
}
