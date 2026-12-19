import type {
    BooleanCapitalizationType,
    BooleanFormatStyleType,
    FormatBooleanArgumentsType,
} from "./format-boolean.type.js";
import { readLocaleWords } from "../utils/locale-words.util.js";

/** The English word of each style, as `[true word, false word]`. */
const englishWords: Record<BooleanFormatStyleType, [string, string]> = {
    "true-false": ["true", "false"],
    "yes-no": ["yes", "no"],
    "on-off": ["on", "off"],
    "enabled-disabled": ["enabled", "disabled"],
    "y-n": ["y", "n"],
    "t-f": ["t", "f"],
    "1-0": ["1", "0"],
};

/**
 * Writes a boolean as a word such as `"true"`, `"no"` or `"ON"`.
 *
 * A bare boolean is written with every default, so `formatBoolean(true)` is
 * `"true"`. The result is always a string. With the `"yes-no"` style and a
 * locale whose language is known, the result is that language's main yes or no
 * word. The input is not mutated.
 *
 * @decision The locale changes only the `"yes-no"` style: `"y-n"` is always `y` and `n`, because a one-letter form of another language's word is not something the table holds.
 * @decision Upper-casing uses `toUpperCase()` without the locale, which gives the right result for every word in the table.
 * @example
 * formatBoolean(true) // "true"
 * formatBoolean({ value: false, style: "on-off", capitalization: "upper" }) // "OFF"
 * formatBoolean({ value: true, style: "yes-no", locale: "fr" }) // "oui"
 * formatBoolean({ value: true, style: "yes-no", capitalization: "sentence" }) // "Yes"
 * @see {@link parseBoolean} Reads a boolean back from text.
 * @see {@link getBooleanWords} Lists the words that stand for a boolean.
 */
export function formatBoolean(
    input: boolean | FormatBooleanArgumentsType,
): string {
    const {
        value,
        style = "true-false",
        locale,
        capitalization = "lower",
    }: FormatBooleanArgumentsType = typeof input === "boolean"
        ? { value: input }
        : input;
    const localeWords =
        style === "yes-no" ? readLocaleWords(locale) : undefined;
    const word = localeWords
        ? (value ? localeWords.truthy : localeWords.falsy)[0]!
        : englishWords[style][value ? 0 : 1];

    return applyCapitalization(word, capitalization);
}

/** Cases a word as `capitalization` says. */
function applyCapitalization(
    word: string,
    capitalization: BooleanCapitalizationType,
): string {
    if (capitalization === "upper") return word.toUpperCase();
    if (capitalization === "sentence") {
        return word.charAt(0).toUpperCase() + word.slice(1);
    }

    return word;
}
