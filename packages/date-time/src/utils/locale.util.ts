import { cachedDateTimeFormat } from "./date-time-format-cache.util.js";

/** The `Intl` parts of a numeric date and the digits it is written in. */
type NumericDateFormatType = {
    parts: Intl.DateTimeFormatPart[];
    numberingSystem: string;
};

/**
 * Whether `locale` is omitted, which means the runtime default, or names only
 * locales `Intl` accepts. An empty string or list is not usable.
 */
export function isUsableLocale(
    locale: string | readonly string[] | undefined,
): boolean {
    if (locale === undefined) return true;
    if (typeof locale === "string") return isLocaleTag(locale);

    return locale.length > 0 && locale.every(isLocaleTag);
}

/** Whether `tag` is a BCP 47 language tag `Intl` accepts. */
function isLocaleTag(tag: string): boolean {
    if (tag === "") return false;

    try {
        Intl.getCanonicalLocales(tag);
        return true;
    } catch {
        return false;
    }
}

/**
 * The numeric date a locale writes, as `Intl` parts, in the Gregorian calendar.
 *
 * The reference day is 26 November 2000, so the parts of the day, month,
 * and year are all different numbers.
 *
 * @returns The parts and the numbering system the locale writes digits in, or `undefined` when the locale is not usable.
 */
export function readNumericDateFormat(
    locale: string | readonly string[] | undefined,
): NumericDateFormatType | undefined {
    const formats = readNumericDateFormats(locale);
    if (formats === undefined) return undefined;

    const [padded, plain] = formats;

    // Some locales, such as Maltese, use another order for padded numbers.
    return fieldOrder(padded.parts) === fieldOrder(plain.parts)
        ? padded
        : plain;
}

/**
 * Both numeric dates a locale writes: with two digits for the day and month,
 * and without a leading zero.
 *
 * @returns The two formats, or `undefined` when the locale is not usable.
 */
export function readNumericDateFormats(
    locale: string | readonly string[] | undefined,
): [NumericDateFormatType, NumericDateFormatType] | undefined {
    if (!isUsableLocale(locale)) return undefined;

    return [
        numericDateFormat(locale, "2-digit"),
        numericDateFormat(locale, "numeric"),
    ];
}

/** The parts of the reference day with the day and month in one width. */
function numericDateFormat(
    locale: string | readonly string[] | undefined,
    width: "2-digit" | "numeric",
): NumericDateFormatType {
    const formatter = cachedDateTimeFormat({
        locale,
        options: {
            timeZone: "UTC",
            calendar: "gregory",
            year: "numeric",
            month: width,
            day: width,
        },
    }) as Intl.DateTimeFormat;

    return {
        parts: formatter.formatToParts(Date.UTC(2000, 10, 26)),
        numberingSystem: formatter.resolvedOptions().numberingSystem,
    };
}

/** The order of the day, month and year, such as `day month year`. */
function fieldOrder(parts: readonly Intl.DateTimeFormatPart[]): string {
    return parts
        .filter(({ type }) => type !== "literal")
        .map(({ type }) => type)
        .join(" ");
}
