import { joinSentenceCase } from "../utils/case-join.util.js";
import { splitIntoWords } from "../utils/words.util.js";

/**
 * Turns a token into a short sentence-style phrase.
 *
 * Words come from the same split as `splitWords`, with apostrophes kept and
 * digits left beside their letters, as in `2nd` and `90's`, and are joined with
 * spaces. The first grapheme is upper-cased and the rest is lower-cased, so
 * `foo_bar` becomes `Foo bar`. An empty string stays empty. A soft hyphen is
 * dropped. Nothing throws and no input is mutated.
 *
 * @example
 * humanize("foo_bar") // "Foo bar"
 * humanize("don't_stop") // "Don't stop"
 * @see {@link toSentenceCase} Converts text to sentence case with a locale.
 * @see {@link splitWords} Splits the text into words.
 * @see {@link toCapitalCase} Capitalizes every word.
 */
export function humanize(text: string): string {
    const words = splitIntoWords(text, {
        keepApostrophes: true,
        keepDigits: true,
    });

    return joinSentenceCase({ words, locale: undefined });
}
