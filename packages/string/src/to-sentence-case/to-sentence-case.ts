import { readTextArguments } from "../utils/arguments.util.js";
import { joinSentenceCase } from "../utils/case-join.util.js";
import { readLocale } from "../utils/locale.util.js";
import { splitIntoWords } from "../utils/words.util.js";
import type { ToSentenceCaseArgumentsType } from "./to-sentence-case.type.js";

/**
 * Converts the text to sentence case (`Foo bar`).
 *
 * The call takes the text itself or one arguments object. Words come from the
 * same split as `splitWords`, with apostrophes kept and digits left beside
 * their letters, as in `2nd` and `90's`, so other punctuation is dropped. The
 * phrase is then lower-cased and the first grapheme is upper-cased. An empty
 * string stays empty. Nothing throws and no input is mutated.
 *
 * @example
 * toSentenceCase("fooBar") // "Foo bar"
 * toSentenceCase("don't stop") // "Don't stop"
 * toSentenceCase({ text: "hello world", locale: "en" }) // "Hello world"
 * @see {@link toCapitalCase} Capitalizes every word.
 * @see {@link toTitleCase} Converts to title case.
 * @see {@link toNoCase} Converts to space-separated lower case.
 * @see {@link humanize} Turns a token into a short sentence-style phrase.
 * @see {@link convertCase} Converts to a case chosen by name.
 * @see {@link splitWords} Splits the text into words.
 */
export function toSentenceCase(
    input: string | ToSentenceCaseArgumentsType,
): string {
    const { text, locale } =
        readTextArguments<ToSentenceCaseArgumentsType>(input);
    const words = splitIntoWords(text, {
        keepApostrophes: true,
        keepDigits: true,
    });

    return joinSentenceCase({ words, locale: readLocale(locale) });
}
