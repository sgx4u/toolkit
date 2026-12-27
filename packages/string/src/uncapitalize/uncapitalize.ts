import { readTextArguments } from "../utils/arguments.util.js";
import { readLocale, toLowerCaseIn } from "../utils/locale.util.js";
import { readFirstGrapheme } from "../utils/units.util.js";
import type { UncapitalizeArgumentsType } from "./uncapitalize.type.js";

/**
 * Lower-cases the first grapheme of the text and leaves the rest unchanged.
 *
 * The call takes the text itself or one arguments object. An empty string
 * stays empty. A family emoji, a combining mark and `\r\n` count as one
 * grapheme. Nothing throws and no input is mutated.
 *
 * @example
 * uncapitalize("Hello") // "hello"
 * uncapitalize("ABC") // "aBC"
 * uncapitalize({ text: "I", locale: "tr" }) // "ı"
 * @see {@link capitalize} Upper-cases the first grapheme.
 * @see {@link isCapitalized} Reports whether the first grapheme is upper case.
 */
export function uncapitalize(
    input: string | UncapitalizeArgumentsType,
): string {
    const { text, locale } =
        readTextArguments<UncapitalizeArgumentsType>(input);
    const first = readFirstGrapheme(text);

    return toLowerCaseIn(first, readLocale(locale)) + text.slice(first.length);
}
