import { isArgumentsObject } from "../utils/arguments.util.js";
import { parseWithPattern } from "../utils/parse-pattern.util.js";
import { isUsableLocale, readNumericDateFormat } from "../utils/locale.util.js";
import { resolveTimeZone } from "../utils/time-zone.util.js";
import type { DetectDatePatternArgumentsType } from "./detect-date-pattern.type.js";

/** 2000-01-01, a leap year, so a pattern without a year does not depend on the clock. */
const referenceInstant = 946_684_800_000;

/** Date patterns, the more exact and more usual ones first. */
const datePatterns = [
    "yyyy-MM-dd",
    "yyyy/MM/dd",
    "yyyy.MM.dd",
    "yyyyMMdd",
    "dd/MM/yyyy",
    "MM/dd/yyyy",
    "dd-MM-yyyy",
    "MM-dd-yyyy",
    "dd.MM.yyyy",
    "MM.dd.yyyy",
    "d/M/yyyy",
    "M/d/yyyy",
    "d-M-yyyy",
    "M-d-yyyy",
    "d.M.yyyy",
    "M.d.yyyy",
    "yyyy-M-d",
    "yyyy/M/d",
    "dd-MMM-yyyy",
    "MMMM d, yyyy",
    "MMM d, yyyy",
    "d MMMM yyyy",
    "d MMM yyyy",
    "EEEE, MMMM d, yyyy",
    "EEE, MMM d, yyyy",
    "EEEE, d MMMM yyyy",
    "EEE, d MMM yyyy",
] as const;

/** What can follow a date: nothing, or a separator and a time of day. */
const timePatterns = [
    "",
    " HH:mm",
    " HH:mm:ss",
    " HH:mm:ss.SSS",
    "'T'HH:mm",
    "'T'HH:mm:ss",
    "'T'HH:mm:ss.SSS",
    " H:mm",
    " H:mm:ss",
    " h:mm a",
    " h:mm:ss a",
] as const;

/**
 * Finds the date patterns that read every non-blank text.
 *
 * The call takes the texts themselves or one arguments object. Each returned
 * pattern is one `parseDateWithPattern` accepts, and every non-blank text
 * parses with it. Blank texts are skipped. Day-first and month-first are
 * told apart by the values: `13/02/2026` fits only `dd/MM/yyyy`. When every
 * value could be either, such as `03/04/2026`, both patterns are returned,
 * best first, rather than one guess: the order `locale` writes a numeric
 * date in comes first, then the pattern with a fixed width. Numeric and ISO
 * dates and dates with a month name are tried, alone or followed by a
 * 12-hour or 24-hour time. Text with a two-digit year or with a zone, such
 * as a final `Z` or `+02:00`, has no pattern `parseDateWithPattern` could
 * read; `parseIsoDateTime` reads the ISO ones. An empty list, only blank
 * texts, no pattern that reads every text, an unusable locale or zone gives
 * `undefined`.
 *
 * @returns The patterns that fit, best first, or `undefined` when none does.
 * @example
 * detectDatePattern(["13/02/2026"]) // ["dd/MM/yyyy", "d/M/yyyy"]
 * detectDatePattern({
 *     texts: ["2026-11-26", "2026-11-27"],
 *     timeZone: "UTC",
 * }) // ["yyyy-MM-dd", "yyyy-M-d"]
 * detectDatePattern({
 *     texts: ["13/02/2026", "14/02/2026"],
 *     timeZone: "UTC",
 * }) // ["dd/MM/yyyy", "d/M/yyyy"]
 * detectDatePattern({
 *     texts: ["03/04/2026"],
 *     locale: "en-US",
 *     timeZone: "UTC",
 * })?.[0] // "MM/dd/yyyy"
 * @see {@link parseDateWithPattern} Parses text with one of these patterns.
 * @see {@link matchesDatePattern} Reports whether text fits a pattern.
 * @see {@link getLocaleDatePattern} Returns the locale's numeric date pattern.
 * @see {@link parseIsoDateTime} Parses ISO 8601 text, also with a zone.
 * @see {@link parseLocaleDate} Parses a locale's numeric date.
 */
export function detectDatePattern(
    input: readonly string[] | DetectDatePatternArgumentsType,
): string[] | undefined {
    const {
        texts,
        timeZone: timeZoneOption,
        locale,
    }: DetectDatePatternArgumentsType = isArgumentsObject(input)
        ? input
        : { texts: input };
    const timeZone = resolveTimeZone({ timeZone: timeZoneOption });
    if (timeZone === undefined) return undefined;
    if (!isUsableLocale(locale)) return undefined;

    const values = texts.filter((text) => text.trim().length > 0);
    if (values.length === 0) return undefined;

    const fitting: string[] = [];
    for (const datePattern of datePatterns) {
        for (const timePattern of timePatterns) {
            const pattern = `${datePattern}${timePattern}`;
            const fits = values.every(
                (value) =>
                    parseWithPattern({
                        value,
                        pattern,
                        timeZone,
                        locale,
                        referenceDate: referenceInstant,
                        disambiguation: undefined,
                    }) !== undefined,
            );
            if (fits) fitting.push(pattern);
        }
    }

    if (fitting.length === 0) return undefined;

    // The sort is stable, so patterns with the same score keep the list order.
    const firstLetter = localeFirstLetter(locale);
    const isLocaleOrder = (pattern: string): number =>
        firstLetter !== undefined && pattern.startsWith(firstLetter) ? 1 : 0;

    return fitting.sort(
        (left, right) => isLocaleOrder(right) - isLocaleOrder(left),
    );
}

/** The letter that starts the day-first or month-first patterns of a locale. */
function localeFirstLetter(
    locale: string | readonly string[] | undefined,
): "d" | "M" | undefined {
    const first = readNumericDateFormat(locale)?.parts.find(
        ({ type }) => type === "day" || type === "month",
    );
    if (first === undefined) return undefined;

    return first.type === "day" ? "d" : "M";
}
