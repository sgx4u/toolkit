import { readTextArguments } from "../utils/arguments.util.js";
import { isLetterText, readLetterLocale } from "../utils/letter-script.util.js";
import type { IsAlphanumericArgumentsType } from "./is-alphanumeric.type.js";

/**
 * Reports whether every grapheme in the text is a letter or a decimal digit.
 *
 * The call takes the text itself or one arguments object. The locale rule
 * matches `isAlpha`, and decimal digits of any script are allowed as well,
 * except with `"ascii"`, which allows only `A-Z`, `a-z` and `0-9`. Empty
 * text and a space give `false`. Nothing throws and no input is mutated.
 *
 * @example
 * isAlphanumeric("abc123") // true
 * isAlphanumeric("") // false
 * isAlphanumeric({ text: "abc123", locale: "ascii" }) // true
 * isAlphanumeric({ text: "١٢٣", locale: "ar" }) // true
 * @see {@link isAlpha} Allows letters only.
 */
export function isAlphanumeric(
    input: string | IsAlphanumericArgumentsType,
): boolean {
    const { text, locale } =
        readTextArguments<IsAlphanumericArgumentsType>(input);

    return isLetterText(text, readLetterLocale(locale), true);
}
