import { readTextArguments } from "../utils/arguments.util.js";
import { listContentWords } from "../utils/stop-words.util.js";
import type { RemoveStopWordsArgumentsType } from "./remove-stop-words.type.js";

/**
 * Removes stop words from the text.
 *
 * The call takes the text itself or one arguments object. Words are split as
 * `countWords` of `@sgx4u/string` splits them, so `don't` is one word, and
 * compared without case. The words that remain are joined with one space, and
 * punctuation is dropped. The default list is English. A language without a
 * list removes no word. French and Italian also drop a stop word or a shortened
 * word before an apostrophe, as in `l'eau` and `lorsqu'il`. Russian `ё` matches
 * `е`. Nothing throws and no input is mutated.
 *
 * @example
 * removeStopWords("the cat and the hat") // "cat hat"
 * removeStopWords({ text: "le chat", locale: "fr" }) // "chat"
 * removeStopWords({ text: "l'eau et le feu", locale: "fr" }) // "eau feu"
 * removeStopWords({ text: "the cat", locale: "xx" }) // "the cat"
 * @see {@link findProfanity} Finds offensive words in a text.
 * @see {@link extractKeywords} Counts the words that remain after this filter.
 */
export function removeStopWords(
    input: string | RemoveStopWordsArgumentsType,
): string {
    const { text, locale } =
        readTextArguments<RemoveStopWordsArgumentsType>(input);

    return listContentWords(text, locale).join(" ");
}
