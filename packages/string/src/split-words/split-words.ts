import { readTextArguments } from "../utils/arguments.util.js";
import { splitIntoWords } from "../utils/words.util.js";
import type { SplitWordsArgumentsType } from "./split-words.type.js";

/**
 * Splits the text into words for case conversion.
 *
 * The call takes the text itself or one arguments object. Separators are
 * Unicode punctuation, symbols and whitespace. A soft hyphen is dropped. An
 * apostrophe (`'` or `’`) between two letters is dropped and does not split the
 * word, so `it's` is `its`. A lowercase letter followed by an uppercase letter
 * starts a word. An uppercase run stays together except the last capital that
 * starts a lowercase word, so `XMLHttpRequest` is `XML`, `Http`, `Request`.
 * Emoji are their own words. A symbol that shows as text, such as `©` or `™`
 * without U+FE0F after it, is a separator. A run of letters with no case,
 * including CJK, is one word. An empty string returns `[]`. The result is a
 * separate array. Nothing throws and no input is mutated.
 *
 * When `mergeAmbiguousCharacters` is `false`, `v1.2` is `v`, `1`, `2`.
 * When it is `true`, `V1.2` is `V1`, `2`, because a separator parts the two
 * numbers, and `version2Beta` is `version2`, `Beta`.
 *
 * @example
 * splitWords("fooBar") // ["foo", "Bar"]
 * splitWords("XMLHttpRequest") // ["XML", "Http", "Request"]
 * splitWords("Windows® 11") // ["Windows", "11"]
 * splitWords({ text: "V1.2", mergeAmbiguousCharacters: true }) // ["V1", "2"]
 * @see {@link toCamelCase} Joins these words in camel case.
 * @see {@link toPascalCase} Joins these words in pascal case.
 * @see {@link toSnakeCase} Joins these words in snake case.
 * @see {@link toKebabCase} Joins these words in kebab case.
 * @see {@link toConstantCase} Joins these words in constant case.
 * @see {@link toDotCase} Joins these words in dot case.
 * @see {@link toPathCase} Joins these words in path case.
 * @see {@link toTrainCase} Joins these words in train case.
 * @see {@link toPascalSnakeCase} Joins these words in pascal snake case.
 * @see {@link toCapitalCase} Joins these words in capital case.
 * @see {@link toNoCase} Joins these words in no case.
 * @see {@link toSentenceCase} Joins these words in sentence case.
 * @see {@link toTitleCase} Joins these words in title case.
 * @see {@link convertCase} Converts the text to a named case.
 * @see {@link humanize} Turns a token into a short phrase from these words.
 * @see {@link getInitials} Reads name initials with a different split.
 */
export function splitWords(input: string | SplitWordsArgumentsType): string[] {
    const { text, mergeAmbiguousCharacters = false } =
        readTextArguments<SplitWordsArgumentsType>(input);

    return splitIntoWords(text, { mergeAmbiguousCharacters });
}
