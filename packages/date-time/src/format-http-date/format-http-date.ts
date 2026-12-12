import type { DateInputType } from "../types/date-input.type.js";
import { readDateInput } from "../utils/date-input.util.js";
import { formatHttpDateText } from "../utils/http-date.util.js";

/**
 * Formats a date as an HTTP IMF-fixdate in GMT.
 *
 * @returns `Thu, 26 Nov 2026 22:00:00 GMT`, or `undefined` when `date` is not usable or its year is outside 0 through 9999.
 * @example
 * formatHttpDate("2026-11-26T22:00:00.000Z"); // "Thu, 26 Nov 2026 22:00:00 GMT"
 */
export function formatHttpDate(date: DateInputType): string | undefined {
    const resolved = readDateInput({
        functionName: "formatHttpDate",
        value: date,
    });
    if (resolved === undefined) return undefined;

    return formatHttpDateText(resolved.getTime());
}
