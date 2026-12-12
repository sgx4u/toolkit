import { typeError } from "../utils/error.util.js";
import { parseHttpDateText } from "../utils/http-date.util.js";

/**
 * Parses an HTTP date in IMF-fixdate, RFC 850, or asctime form.
 *
 * Text that does not match returns `undefined`. A two-digit RFC 850 year is
 * the latest year with those last two digits that is not more than 50
 * years after the current year, as RFC 9110 requires.
 *
 * @throws {@link TypeError} When `value` is not a string.
 * @example
 * parseHttpDate("Thu, 26 Nov 2026 22:00:00 GMT")?.toISOString(); // "2026-11-26T22:00:00.000Z"
 */
export function parseHttpDate(value: string): Date | undefined {
    if (typeof value !== "string") {
        throw typeError({
            functionName: "parseHttpDate",
            argumentName: "value",
            requirement: "a string",
            value,
        });
    }

    const instant = parseHttpDateText({ value, now: Date.now() });
    return instant === undefined ? undefined : new Date(instant);
}
