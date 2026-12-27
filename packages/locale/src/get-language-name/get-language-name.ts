import { getLanguage } from "../get-language/get-language.js";
import { findDisplayName } from "../utils/display-name.util.js";
import type { GetLanguageNameArgumentsType } from "./get-language-name.type.js";

/**
 * Returns the name of a language in a locale.
 *
 * The call takes the code, or an object with a locale. The code is any code
 * `getLanguage` reads. The name comes from `Intl.DisplayNames`. Without a
 * locale, or when the runtime has no name in it, the result is the English
 * name of the data. So it is for Tagalog and Twi, which `Intl` names as
 * Filipino and Akan. An unknown language gives `undefined`.
 *
 * @throws {RangeError} When `locale` is not a BCP 47 locale.
 * @example
 * getLanguageName("de") // "German"
 * getLanguageName({ language: "ger", locale: "es" }) // "alemán"
 * getLanguageName({ language: "tw", locale: "de" }) // "Twi"
 * getLanguageName("zz") // undefined
 * @see {@link getLanguage} The whole record.
 */
export function getLanguageName(
    input: string | GetLanguageNameArgumentsType,
): string | undefined {
    const { language: code, locale }: GetLanguageNameArgumentsType =
        typeof input === "string" ? { language: input } : input;
    const record = getLanguage(code);
    const localized = findDisplayName({
        functionName: "getLanguageName",
        type: "language",
        code: record?.code,
        locale,
    });

    return record && (localized ?? record.name);
}
