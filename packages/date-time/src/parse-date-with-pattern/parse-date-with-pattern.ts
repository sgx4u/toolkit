import { parseWithPattern } from "../utils/parse-pattern.util.js";
import type { ParseDateWithPatternArgumentsType } from "./parse-date-with-pattern.type.js";

/**
 * Parses text written with the same tokens as `formatDate`.
 *
 * Numeric tokens are matched exactly. Month names, weekday names, eras,
 * and AM/PM are matched from `Intl` for `locale`, using the Gregorian
 * calendar. A day that does not exist returns `undefined`; the parser does
 * not roll it into the next month. Missing fields come from
 * `referenceDate`, except time fields, which become zero when any date
 * field is present. Tokens that `formatDate` can write but this cannot
 * read (`yy`, `Y`, `Q`, `w`, `D`, `e`, `X`, `x`, `O`, `z`, `VV`) are rejected.
 * An ambiguous name, such as the narrow month `J`, returns `undefined`.
 *
 * @throws {@link TypeError} When `value` or `pattern` is not a string.
 * @throws {@link RangeError} When the pattern contains a token that cannot be read, `timeZone` is invalid, `locale` is invalid, or `disambiguation` is not one of the four modes.
 * @example
 * parseDateWithPattern({ value: "2026-11-26 03:30", pattern: "yyyy-MM-dd HH:mm", timeZone: "Asia/Kolkata" })?.toISOString(); // "2026-11-25T22:00:00.000Z"
 */
export function parseDateWithPattern({
    value,
    pattern,
    timeZone,
    locale,
    referenceDate,
    disambiguation,
}: ParseDateWithPatternArgumentsType): Date | undefined {
    return parseWithPattern({
        functionName: "parseDateWithPattern",
        value,
        pattern,
        timeZone,
        locale,
        referenceDate,
        disambiguation,
    });
}
