import { readTextArguments } from "../utils/arguments.util.js";
import {
    readLocale,
    toLowerCaseIn,
    toUpperCaseIn,
} from "../utils/locale.util.js";
import type { SwapCaseArgumentsType } from "./swap-case.type.js";

/**
 * Swaps the case of every cased character in the text.
 *
 * The call takes the text itself or one arguments object. Characters that
 * are not cased stay as they are. An empty string stays empty. Nothing
 * throws and no input is mutated.
 *
 * @example
 * swapCase("Hello") // "hELLO"
 * swapCase("123") // "123"
 * swapCase({ text: "Istanbul", locale: "tr" }) // "ıSTANBUL"
 * @see {@link isLowerCase} Reports whether the text is already lower case.
 * @see {@link isUpperCase} Reports whether the text is already upper case.
 */
export function swapCase(input: string | SwapCaseArgumentsType): string {
    const { text, locale } = readTextArguments<SwapCaseArgumentsType>(input);
    const locales = readLocale(locale);
    let swapped = "";
    for (const character of text) {
        const lower = toLowerCaseIn(character, locales);
        if (character !== lower) {
            const upper = toUpperCaseIn(character, locales);
            swapped += character === upper ? lower : character;
        } else {
            swapped += toUpperCaseIn(character, locales);
        }
    }

    return swapped;
}
