import { LANGUAGES } from "../data/languages.data.js";
import type { LanguageType } from "../get-language/get-language.type.js";
import { findDisplayName } from "../utils/display-name.util.js";
import { sortByName } from "../utils/sort-by-name.util.js";
import type { ListLanguagesArgumentsType } from "./list-languages.type.js";

/**
 * Lists the languages of ISO 639-1 sorted by name, for a language menu.
 *
 * Without a locale the order is that of the English names. With one it is the
 * order of the names `getLanguageName` gives in it. The array is a new one on
 * every call and the records in it are shared. A menu usually offers the few
 * languages an app is translated into, so look those up with `getLanguage`.
 *
 * @throws {RangeError} When `locale` is not a BCP 47 locale.
 * @example
 * listLanguages().length // 183
 * listLanguages()[0]?.name // "Abkhazian"
 * @see {@link getLanguage} One language with its native name.
 * @see {@link LANGUAGES} Every language by code.
 */
export function listLanguages(
    listLanguagesArguments: ListLanguagesArgumentsType = {},
): LanguageType[] {
    const { locale } = listLanguagesArguments;

    return sortByName({
        items: LANGUAGES,
        nameOf: (language) =>
            findDisplayName({
                functionName: "listLanguages",
                type: "language",
                code: language.code,
                locale,
            }) ?? language.name,
        locale,
    });
}
