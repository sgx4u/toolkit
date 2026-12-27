import type { LocaleType } from "@sgx4u/string";

/**
 * Reads a `locale` argument. A tag `Intl` refuses, such as `"en_US"`, an
 * empty list and an omitted locale all mean English.
 *
 * @example
 * readLocale("tr") // ["tr"]
 * readLocale("en_US") // ["en"]
 */
export function readLocale(locale: LocaleType | undefined): string[] {
    try {
        const tags = Intl.getCanonicalLocales(locale as string | string[]);

        return tags.length > 0 ? tags : ["en"];
    } catch {
        return ["en"];
    }
}

/**
 * The language of the first tag of `locale`, without a script or a region.
 *
 * @example
 * readLanguage("az-Latn-AZ") // "az"
 * readLanguage(undefined) // "en"
 */
export function readLanguage(locale: LocaleType | undefined): string {
    return readLocale(locale)[0]!.split("-")[0]!;
}

/**
 * `text` in lower case. Turkish and Azerbaijani pair `I` with `ı` and `İ`
 * with `i`. Every other `language` uses the Unicode default, never the locale
 * of the host. That includes Lithuanian, whose rule would part `Ì` from the
 * `ì` a keyboard types.
 *
 * @example
 * toLowerCaseOf("IŞIK", "tr") // "ışık"
 * toLowerCaseOf("IN", "en") // "in"
 */
export function toLowerCaseOf(text: string, language: string): string {
    return hasDotlessI(language)
        ? text.toLocaleLowerCase(language)
        : text.toLowerCase();
}

/**
 * Whether `ı` and `i` are two letters of `language`, as in Turkish and
 * Azerbaijani.
 *
 * @example
 * hasDotlessI("tr") // true
 * hasDotlessI("en") // false
 */
export function hasDotlessI(language: string): boolean {
    return language === "tr" || language === "az";
}
