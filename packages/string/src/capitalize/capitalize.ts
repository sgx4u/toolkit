import { readTextArguments } from "../utils/arguments.util.js";
import {
    capitalizeFirst,
    readLocale,
    toLowerCaseIn,
} from "../utils/locale.util.js";
import type { CapitalizeArgumentsType } from "./capitalize.type.js";

/**
 * Upper-cases the first grapheme of the text.
 *
 * The call takes the text itself or one arguments object. When
 * `restToLowerCase` is `true`, which is the default, the rest of the text
 * is lower-cased first. An empty string stays empty. A family emoji, a
 * combining mark and `\r\n` count as one grapheme. A character that becomes
 * several letters gives one capital, so the ligature `ﬁ` becomes `Fi`. Nothing
 * throws and no input is mutated.
 *
 * @example
 * capitalize("hello") // "Hello"
 * capitalize("ÉCLAIR") // "Éclair"
 * capitalize({ text: "hELLO", restToLowerCase: false }) // "HELLO"
 * capitalize({ text: "istanbul", locale: "tr" }) // "İstanbul"
 * @see {@link uncapitalize} Lower-cases the first grapheme.
 * @see {@link isCapitalized} Reports whether the first grapheme is upper case.
 * @see {@link getInitials} Reads the first grapheme of each name word.
 */
export function capitalize(input: string | CapitalizeArgumentsType): string {
    const {
        text,
        locale,
        restToLowerCase = true,
    } = readTextArguments<CapitalizeArgumentsType>(input);
    const locales = readLocale(locale);
    const source = restToLowerCase ? toLowerCaseIn(text, locales) : text;

    return capitalizeFirst(source, locales);
}
