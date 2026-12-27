import { getDateTimeFormat } from "./intl-formatters.util.js";

/** Reads a locale tag, or throws a `RangeError` that names the caller. */
export function assertLocale(
    functionName: string,
    argument: string,
    locale: string,
): Intl.Locale {
    try {
        return new Intl.Locale(locale);
    } catch {
        throw new RangeError(
            `${functionName}: ${argument} must be a BCP 47 language tag, received ${JSON.stringify(locale)}`,
        );
    }
}

/** Throws a `RangeError` for a time zone that `Intl` does not know. */
export function assertTimeZone(
    functionName: string,
    timeZone: string | undefined,
): void {
    if (timeZone === undefined) return;

    try {
        getDateTimeFormat("en", { timeZone });
    } catch {
        throw new RangeError(
            `${functionName}: timeZone must be a time zone Intl knows, received ${JSON.stringify(timeZone)}`,
        );
    }
}
