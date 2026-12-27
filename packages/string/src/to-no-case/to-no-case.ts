import { readTextArguments } from "../utils/arguments.util.js";
import { joinCaseWords } from "../utils/case-join.util.js";
import { readLocale } from "../utils/locale.util.js";
import { splitIntoWords } from "../utils/words.util.js";
import type { ToNoCaseArgumentsType } from "./to-no-case.type.js";

/**
 * Converts the text to space-separated lower case (`foo bar`).
 *
 * The call takes the text itself or one arguments object. Words come from
 * `splitWords` and are joined with spaces in lower case. An empty string
 * stays empty. Nothing throws and no input is mutated.
 *
 * @example
 * toNoCase("fooBar") // "foo bar"
 * toNoCase("XMLHttpRequest") // "xml http request"
 * toNoCase({ text: "hello world", locale: "en" }) // "hello world"
 * @see {@link toCapitalCase} Converts to capital case.
 * @see {@link toSentenceCase} Capitalizes only the first grapheme.
 * @see {@link convertCase} Converts to a case chosen by name.
 * @see {@link splitWords} Splits the text into the words this function joins.
 */
export function toNoCase(input: string | ToNoCaseArgumentsType): string {
    const { text, locale } = readTextArguments<ToNoCaseArgumentsType>(input);
    const words = splitIntoWords(text);

    return joinCaseWords({
        words,
        caseName: "no-case",
        locale: readLocale(locale),
        keepConsecutiveUppercase: false,
    });
}
