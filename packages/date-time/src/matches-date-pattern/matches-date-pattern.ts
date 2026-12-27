import { parseWithPattern } from "../utils/parse-pattern.util.js";
import type { MatchesDatePatternArgumentsType } from "./matches-date-pattern.type.js";

/** 2000-01-01, a leap year, so a pattern without a year does not depend on the clock. */
const referenceInstant = 946_684_800_000;

/**
 * Reports whether text fits a date pattern and is a real date.
 *
 * The text must match the pattern and be a real calendar date, so 30
 * February does not match. Fields the pattern omits come from 1 January
 * 2000, so the answer never depends on the clock: `MM-dd` accepts
 * `02-29`. A weekday is checked against the date only when the pattern has
 * a year. `locale` supplies names when the pattern uses them. A token
 * that cannot be read, an unknown token, a pattern of more than 500
 * pieces, an unusable locale, or text that does not fit gives `false`.
 *
 * @decision A weekday without a year fits any real date and is not checked against the year 2000, because every date falls on every weekday in some year.
 * @example
 * matchesDatePattern({ value: "2026-11-26", pattern: "yyyy-MM-dd" }); // true
 * matchesDatePattern({ value: "26/11/2026", pattern: "dd/MM/yyyy" }); // true
 * matchesDatePattern({ value: "2026-02-30", pattern: "yyyy-MM-dd" }); // false
 * matchesDatePattern({ value: "11/26/2026", pattern: "yyyy-MM-dd" }); // false
 * matchesDatePattern({ value: "Thursday, November 26", pattern: "EEEE, MMMM d", locale: "en-US" }); // true
 * @see {@link parseDateWithPattern} Parses the same patterns into a date.
 * @see {@link getLocaleDatePattern} Returns the locale's numeric pattern.
 * @see {@link isValidDate} Reports whether a value is a real date.
 * @see {@link detectDatePattern} Finds the patterns that read a list of texts.
 */
export function matchesDatePattern(
    matchesDatePatternArguments: MatchesDatePatternArgumentsType,
): boolean {
    const { value, pattern, locale } = matchesDatePatternArguments;

    return (
        parseWithPattern({
            value,
            pattern,
            timeZone: "UTC",
            locale,
            referenceDate: referenceInstant,
            disambiguation: undefined,
            matchesAnyYear: true,
        }) !== undefined
    );
}
