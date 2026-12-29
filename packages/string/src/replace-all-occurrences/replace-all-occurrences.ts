import { replaceWholeGraphemeMatches } from "../utils/grapheme-match.util.js";
import type { ReplaceAllOccurrencesArgumentsType } from "./replace-all-occurrences.type.js";

/**
 * Replaces every match of `pattern` with `replacement`.
 *
 * A string pattern is literal, including `$`, and skips a match that starts
 * or ends inside a grapheme, such as `e` in `e\u0301`. The point between `\r`
 * and `\n` still counts as a boundary. An empty string pattern leaves the
 * text unchanged. A `RegExp` is copied with the global flag so the caller's
 * `lastIndex` is not left changed, and it matches as written. Nothing throws
 * and no input is mutated.
 *
 * @example
 * replaceAllOccurrences({ text: "a-a", pattern: "-", replacement: "_" }) // "a_a"
 * replaceAllOccurrences({ text: "a$b", pattern: "$", replacement: "x" }) // "axb"
 * replaceAllOccurrences({ text: "e\u0301 e", pattern: "e", replacement: "x" }) // "e\u0301 x"
 * @see {@link countOccurrences} Counts how many times a search occurs.
 * @see {@link highlightMatches} Wraps each match of a query.
 * @see {@link replaceMany} Replaces many search texts in one pass.
 */
export function replaceAllOccurrences({
    text,
    pattern,
    replacement,
}: ReplaceAllOccurrencesArgumentsType): string {
    if (pattern instanceof RegExp) {
        return replaceWithExpression(text, pattern, replacement);
    }

    if (pattern.length === 0) return text;

    return replaceWholeGraphemeMatches(text, pattern, replacement);
}

/** Replaces every match of a copied global expression. */
function replaceWithExpression(
    text: string,
    pattern: RegExp,
    replacement: string,
): string {
    const flags = pattern.flags.includes("g")
        ? pattern.flags
        : `${pattern.flags}g`;
    const copy = new RegExp(pattern.source, flags);

    return text.replace(copy, () => replacement);
}
