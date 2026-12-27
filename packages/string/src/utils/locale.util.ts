import type { LocaleType } from "../types/locale.type.js";
import { readFirstGrapheme } from "./units.util.js";

/**
 * Reads a `locale` argument. A tag `Intl` refuses, such as `"en_US"`, an
 * empty list and an omitted locale all give `undefined`, which means the
 * locale-independent rules.
 *
 * @example
 * readLocale("tr") // ["tr"]
 * readLocale("en_US") // undefined
 */
export function readLocale(
    locale: LocaleType | undefined,
): string[] | undefined {
    if (locale === undefined) return undefined;

    try {
        const tags = Intl.getCanonicalLocales(locale as string | string[]);

        return tags.length > 0 ? tags : undefined;
    } catch {
        return undefined;
    }
}

/**
 * Lower-cases text with the rules of `locale`, or with the
 * locale-independent rules when there is none.
 */
export function toLowerCaseIn(
    text: string,
    locale: string[] | undefined,
): string {
    return locale === undefined
        ? text.toLowerCase()
        : text.toLocaleLowerCase(locale);
}

/**
 * Upper-cases text with the rules of `locale`, or with the
 * locale-independent rules when there is none.
 */
export function toUpperCaseIn(
    text: string,
    locale: string[] | undefined,
): string {
    return locale === undefined
        ? text.toUpperCase()
        : text.toLocaleUpperCase(locale);
}

/**
 * Upper-cases the first grapheme of text and leaves the rest. A character that
 * becomes several letters, such as `ß` or the ligature `ﬁ`, gives one capital.
 *
 * @example
 * capitalizeFirst("ﬁle", undefined) // "File"
 */
export function capitalizeFirst(
    text: string,
    locale: string[] | undefined,
): string {
    const first = readFirstGrapheme(text);
    // Lower-cased without the locale, as Turkish would take the dot of the `i`.
    const capital = toUpperCaseIn(first, locale).replace(
        /(\p{Lu})(.+)/su,
        (_, letter: string, rest: string) => letter + rest.toLowerCase(),
    );

    return capital + text.slice(first.length);
}
