import { readDateInput } from "../utils/date-input.util.js";
import { typeError } from "../utils/error.util.js";
import {
    formatWithPattern,
    readPattern,
} from "../utils/format-pattern.util.js";
import { assertLocale } from "../utils/locale.util.js";
import { readDateParts, resolveTimeZone } from "../utils/time-zone.util.js";
import type { FormatDateArgumentsType } from "./format-date.type.js";

/**
 * Formats a date with Unicode CLDR field tokens.
 *
 * Text inside single quotes is copied literally, and `''` is one quote.
 * Numeric fields use Latin digits. Month names, weekday names, eras, day
 * periods, and zone names come from `Intl`. An ASCII letter run that is
 * not a supported token throws.
 *
 * @returns The formatted text, or `undefined` when `date` is not usable.
 * @throws {@link TypeError} When `pattern` is not a string.
 * @throws {@link RangeError} When the zone, the locale, or a token is invalid.
 * @example
 * formatDate({
 *   date: "2026-11-25T22:00:00.000Z",
 *   pattern: "yyyy-MM-dd HH:mm",
 *   timeZone: "Asia/Kolkata",
 * }); // "2026-11-26 03:30"
 */
export function formatDate({
    date,
    pattern,
    timeZone,
    locale,
}: FormatDateArgumentsType): string | undefined {
    if (typeof pattern !== "string") {
        throw typeError({
            functionName: "formatDate",
            argumentName: "pattern",
            requirement: "a string",
            value: pattern,
        });
    }

    assertLocale({ locale, functionName: "formatDate" });
    const pieces = readPattern({
        pattern,
        functionName: "formatDate",
        forParsing: false,
    });
    const zone = resolveTimeZone({ functionName: "formatDate", timeZone });
    const resolved = readDateInput({
        functionName: "formatDate",
        value: date,
        timeZone: zone,
    });
    if (resolved === undefined) return undefined;

    const instant = resolved.getTime();
    return formatWithPattern({
        parts: readDateParts({ epochMilliseconds: instant, timeZone: zone }),
        pieces,
        locale,
        timeZone: zone,
        instant,
    });
}
