import { assertLocale } from "./assert-locale.util.js";
import { getDisplayNames } from "./intl-formatters.util.js";

/** What `findDisplayName` is asked for. */
export type DisplayNameArgumentsType = {
    /** The function a caller used, for the error message. */
    functionName: string;
    /** The kind of code. */
    type: "region" | "currency" | "language";
    /** A code `Intl.DisplayNames` reads, or `undefined` for an unknown one. */
    code: string | undefined;
    /** A BCP 47 locale, or `undefined` for the English name of the data. */
    locale: string | undefined;
};

/** `tl` and `tw`, which `Intl` names "Filipino" and "Akan". */
const readAsAnother: ReadonlySet<string> = new Set(["tl", "tw"]);

/**
 * The name of a code in a locale from `Intl.DisplayNames`, or `undefined`
 * when there is no code or locale, the runtime has no name in the locale, or it
 * names the code as another language.
 *
 * @throws {RangeError} When `locale` is not a BCP 47 locale, with or without a
 * code.
 */
export function findDisplayName(
    displayNameArguments: DisplayNameArgumentsType,
): string | undefined {
    const { functionName, type, code, locale } = displayNameArguments;
    if (locale === undefined) return undefined;
    assertLocale(functionName, "locale", locale);
    if (code === undefined) return undefined;
    if (type === "language" && readAsAnother.has(code)) return undefined;
    // `Intl` would answer in the language of the computer for such a locale.
    if (Intl.DisplayNames.supportedLocalesOf(locale).length === 0) {
        return undefined;
    }

    return getDisplayNames(locale, type).of(code);
}
