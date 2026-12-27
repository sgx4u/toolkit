import { findLiteralMatches } from "../utils/literal-matches.util.js";
import { readLocale } from "../utils/locale.util.js";
import { foldSearchText } from "../utils/search.util.js";
import type { ReplaceManyArgumentsType } from "./replace-many.type.js";

/**
 * Replaces many search texts in one pass over the original.
 *
 * The text is read from left to right, and at one position the longest search
 * that matches wins. A replacement is never searched again, so two words can
 * be swapped. An empty search is ignored. `$` in a replacement is literal. A
 * match that starts or ends inside a grapheme is skipped, except that the
 * point between `\r` and `\n` still counts as a boundary. The time grows with
 * the length of the text and not with the number of searches. Nothing throws
 * and no input is mutated.
 *
 * @example
 * replaceMany({ text: "cat catalog", replacements: { cat: "dog", catalog: "list" } })
 * // "dog list"
 * replaceMany({ text: "a$b", replacements: [["$", "x"]] }) // "axb"
 * @see {@link replaceAllOccurrences} Replaces every match of one pattern.
 * @see {@link includesAny} Reports whether any search appears.
 */
export function replaceMany({
    text,
    replacements,
    ignoreCase = false,
    locale,
}: ReplaceManyArgumentsType): string {
    const tags = readLocale(locale);
    const pairs = readReplacementPairs(replacements);
    const replacementBySearch = new Map(
        pairs.map(([search, replacement]) => [
            foldSearchText(search, ignoreCase, tags),
            replacement,
        ]),
    );
    const matches = findLiteralMatches({
        text,
        queries: pairs.map(([search]) => search),
        ignoreCase,
        locale: tags,
    });

    const folded = foldSearchText(text, ignoreCase, tags);
    let result = "";
    let kept = 0;
    for (const { start, end } of matches) {
        const replacement = replacementBySearch.get(folded.slice(start, end))!;
        result += text.slice(kept, start) + replacement;
        kept = end;
    }

    return result + text.slice(kept);
}

/** Reads pairs or a record into a list. */
function readReplacementPairs(
    replacements: ReplaceManyArgumentsType["replacements"],
): readonly (readonly [string, string])[] {
    return Array.isArray(replacements)
        ? (replacements as readonly (readonly [string, string])[])
        : Object.entries(replacements as Readonly<Record<string, string>>);
}
