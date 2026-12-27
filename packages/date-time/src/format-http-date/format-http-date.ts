import type { DateInputType } from "../types/date-input.type.js";
import { readDateInput } from "../utils/date-input.util.js";
import { formatHttpDateText } from "../utils/http-date.util.js";

/**
 * Formats a date as an HTTP IMF-fixdate in GMT.
 *
 * The text is always GMT. Milliseconds are truncated, so `23:59:59.999`
 * stays on that second. A value that is not a real date, or a year
 * outside 0 through 9999, gives `undefined`, because the format has four
 * digits.
 * A date-only string is midnight in the system time zone.
 *
 * @example
 * formatHttpDate("2026-11-26T22:00:00.000Z"); // "Thu, 26 Nov 2026 22:00:00 GMT"
 * formatHttpDate("2024-02-29T00:00:00.000Z"); // "Thu, 29 Feb 2024 00:00:00 GMT"
 * formatHttpDate("2024-02-29T23:59:59.999Z"); // "Thu, 29 Feb 2024 23:59:59 GMT"
 * formatHttpDate("2025-01-01T00:00:00.000Z"); // "Wed, 01 Jan 2025 00:00:00 GMT"
 * @see {@link parseHttpDate} Reads an HTTP date.
 * @see {@link formatRfc2822Date} Writes a date with a numeric offset.
 */
export function formatHttpDate(date: DateInputType): string | undefined {
    const resolved = readDateInput({ value: date });
    if (resolved === undefined) return undefined;

    return formatHttpDateText(resolved.getTime());
}
