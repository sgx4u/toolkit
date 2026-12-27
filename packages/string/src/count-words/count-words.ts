import { readTextArguments } from "../utils/arguments.util.js";
import { readLocale } from "../utils/locale.util.js";
import { countProseWords } from "../utils/prose.util.js";
import type { CountWordsArgumentsType } from "./count-words.type.js";

/**
 * Counts the words of prose with `Intl.Segmenter`.
 *
 * The call takes the text itself or one arguments object. A word is a
 * segment the segmenter marks as word-like, so `don't`, `iPhone`, and
 * `1,000` are one word each, and punctuation and emoji are not words.
 * Chinese, Japanese, and Thai text is split by the segmenter's dictionary.
 * An empty string returns 0. Without a locale, or with a tag `Intl`
 * refuses, the segmenter uses `"en"`. Nothing throws and no input is
 * mutated.
 *
 * @example
 * countWords("foo bar") // 2
 * countWords("Don't stop, iPhone 15!") // 4
 * countWords("") // 0
 * @see {@link getReadingTime} Estimates reading time from the same word count.
 * @see {@link splitSentences} Splits the same prose into sentences.
 */
export function countWords(input: string | CountWordsArgumentsType): number {
    const { text, locale } = readTextArguments<CountWordsArgumentsType>(input);

    return countProseWords(text, readLocale(locale));
}
