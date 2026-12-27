import { LANGUAGES } from "../data/languages.data.js";
import type { LanguageType } from "./get-language.type.js";

let languageByCode: Map<string, LanguageType> | undefined;

/**
 * Returns a language by its two- or three-letter code.
 *
 * The code is ISO 639-1, such as `de`, or either ISO 639-2 code, such as `deu`
 * and `ger`, in any letter case. A locale such as `en-US` is not a language
 * code. An unknown code gives `undefined`. The record is shared, so do not
 * change it.
 *
 * @example
 * getLanguage("ta")?.name // "Tamil"
 * getLanguage("GER")?.code // "de"
 * getLanguage("ar")?.direction // "rtl"
 * getLanguage("en-US") // undefined
 * @see {@link LANGUAGES} Every language.
 */
export function getLanguage(code: string): LanguageType | undefined {
    return readLanguages().get(code.toLowerCase());
}

/** The languages by each of their codes, built on the first call. */
function readLanguages(): Map<string, LanguageType> {
    languageByCode ??= new Map(
        LANGUAGES.flatMap((language) =>
            [language.code, language.alpha3, language.bibliographicCode]
                .filter((code) => code !== undefined)
                .map((code): [string, LanguageType] => [code, language]),
        ),
    );

    return languageByCode;
}
