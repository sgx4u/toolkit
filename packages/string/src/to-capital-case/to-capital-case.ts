import { readTextArguments } from "../utils/arguments.util.js";
import { joinCaseWords } from "../utils/case-join.util.js";
import { readLocale } from "../utils/locale.util.js";
import { splitIntoWords } from "../utils/words.util.js";
import type { ToCapitalCaseArgumentsType } from "./to-capital-case.type.js";

/**
 * Converts the text to capital case (`Foo Bar`).
 *
 * The call takes the text itself or one arguments object. Words come from the
 * same split as `splitWords`, with apostrophes kept and digits left beside
 * their letters, as in `2nd` and `90's`, and each word is capitalized. With
 * `keepCapitals`, only spaces and punctuation split words, and a word with a
 * capital after its first letter stays as written. An empty string stays empty.
 * Nothing throws and no input is mutated.
 *
 * @example
 * toCapitalCase("fooBar") // "Foo Bar"
 * toCapitalCase("don't stop") // "Don't Stop"
 * toCapitalCase({ text: "new iPhone", keepCapitals: true }) // "New iPhone"
 * toCapitalCase({ text: "hello world", locale: "en" }) // "Hello World"
 * @see {@link toTitleCase} Converts to title case, with optional small words.
 * @see {@link toSentenceCase} Capitalizes only the first grapheme.
 * @see {@link toNoCase} Converts to space-separated lower case.
 * @see {@link convertCase} Converts to a case chosen by name.
 * @see {@link humanize} Turns a token into a short sentence-style phrase.
 * @see {@link splitWords} Splits the text into words.
 */
export function toCapitalCase(
    input: string | ToCapitalCaseArgumentsType,
): string {
    const {
        text,
        locale,
        keepCapitals = false,
    } = readTextArguments<ToCapitalCaseArgumentsType>(input);
    const words = splitIntoWords(text, {
        keepApostrophes: true,
        keepDigits: true,
        keepCapitals,
    });

    return joinCaseWords({
        words,
        caseName: "capital",
        locale: readLocale(locale),
        keepConsecutiveUppercase: false,
        keepCapitals,
    });
}
