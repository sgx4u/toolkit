import { parseWithPattern } from "../utils/parse-pattern.util.js";
import type { MatchesDatePatternArgumentsType } from "./matches-date-pattern.type.js";

/** 2000-01-01, a leap year, so a pattern without a year does not depend on the clock. */
const referenceInstant = 946_684_800_000;

/**
 * Reports whether text fits a date pattern and is a real date.
 *
 * Fields the pattern omits come from 1 January 2000, so the answer never
 * depends on the clock: `MM-dd` accepts `02-29`.
 *
 * @throws {@link TypeError} When `value` or `pattern` is not a string.
 * @throws {@link RangeError} When the pattern contains a token that cannot be read, or `locale` is invalid.
 * @example
 * matchesDatePattern({ value: "2026-11-26", pattern: "yyyy-MM-dd" }); // true
 */
export function matchesDatePattern({
    value,
    pattern,
    locale,
}: MatchesDatePatternArgumentsType): boolean {
    return (
        parseWithPattern({
            functionName: "matchesDatePattern",
            value,
            pattern,
            timeZone: "UTC",
            locale,
            referenceDate: referenceInstant,
            disambiguation: undefined,
        }) !== undefined
    );
}
