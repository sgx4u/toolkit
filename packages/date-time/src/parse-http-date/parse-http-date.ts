import { parseHttpDateText } from "../utils/http-date.util.js";

/**
 * Parses an HTTP date in IMF-fixdate, RFC 850, or asctime form.
 *
 * Text that does not match gives `undefined`. The weekday must agree with
 * the calendar day, the clock must be a real time, and IMF-fixdate
 * requires `GMT`. Every accepted form is GMT. A two-digit RFC 850 year is
 * the latest year with those last two digits that is not more than 50
 * years after the current year, as RFC 9110 requires. With the clock in
 * 2026, `70` is 2070 and `77` is 1977. The current year comes from the
 * system clock, because the function takes one string and has no `now`.
 * The day in RFC 850 has two digits.
 *
 * @example
 * parseHttpDate("Thu, 26 Nov 2026 22:00:00 GMT")?.toISOString(); // "2026-11-26T22:00:00.000Z"
 * parseHttpDate("Thu Nov  5 00:00:00 2026")?.toISOString(); // "2026-11-05T00:00:00.000Z"
 * parseHttpDate("not a date"); // undefined
 * @see {@link formatHttpDate} Writes an IMF-fixdate in GMT.
 * @see {@link parseRfc2822Date} Reads an email date header.
 */
export function parseHttpDate(value: string): Date | undefined {
    const instant = parseHttpDateText({ value, now: Date.now() });

    return instant === undefined ? undefined : new Date(instant);
}
