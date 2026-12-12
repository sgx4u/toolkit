import { typeError } from "../utils/error.util.js";
import { parseHTTPDateText } from "../utils/http-date.util.js";

/**
 * Parses an HTTP date in IMF-fixdate, RFC 850, or asctime form.
 *
 * Text that does not match returns `undefined`. A two-digit RFC 850 year is
 * the latest year with those last two digits that is not more than 50
 * years after the current year, as RFC 9110 requires.
 *
 * @throws {@link TypeError} When `value` is not a string.
 * @example
 * parseHTTPDate("Thu, 26 Nov 2026 22:00:00 GMT")?.toISOString(); // "2026-11-26T22:00:00.000Z"
 */
export function parseHTTPDate(value: string): Date | undefined {
    if (typeof value !== "string") {
        throw typeError({
            functionName: "parseHTTPDate",
            argumentName: "value",
            requirement: "a string",
            value,
        });
    }

    const instant = parseHTTPDateText({ value, now: Date.now() });
    return instant === undefined ? undefined : new Date(instant);
}
