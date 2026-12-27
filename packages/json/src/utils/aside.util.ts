import { isObjectValue } from "./json-data.util.js";
import type { JsonReaderType } from "./json-reader.util.js";

/**
 * Tells whether a closed value may be a part of the prose, so that an object or
 * array that follows is taken instead: an empty object `{}`, one number in
 * brackets, such as the citation `[1]`, an empty array, such as a Markdown task
 * box, an array directly after a word, such as `data["name"]`, an array of one
 * text with a quote that is not escaped, such as `["asc" | "desc"]`, or a list
 * of up to five whole numbers, such as the citations `[1, 2]`. `before` is the
 * character in front of the value.
 *
 * Chinese and Japanese put no space before a value, so an array after a word is
 * a value when it holds an object, or an array where the word does not end like
 * code: `结果是[[1, 2]]` is one, and `df[["a", "b"]]` is not.
 */
export function readAside(
    { isDone, root, isClearlyJson, hasLooseQuote }: JsonReaderType,
    before: string,
): "citation" | "numbers" | "other" | undefined {
    if (!isDone) return undefined;

    if (!Array.isArray(root)) {
        return Object.keys(root as object).length === 0 ? "other" : undefined;
    }

    const items = root as unknown[];
    const isNumbers =
        items.length <= 5 &&
        items.every((item) => Number.isInteger(item) && Number(item) >= 0);
    if (items.length === 1 && isNumbers) return "citation";

    const isCode = /[\w$\]]/.test(before);
    const isAfterWord =
        /[\p{L}\p{N}_$\]]/u.test(before) &&
        !items.some((item) =>
            Array.isArray(item) ? !isCode : isObjectValue(item),
        );

    const isQuotedProse = !isClearlyJson && hasLooseQuote;
    if (items.length === 0 || isAfterWord || isQuotedProse) return "other";

    return isNumbers ? "numbers" : undefined;
}
