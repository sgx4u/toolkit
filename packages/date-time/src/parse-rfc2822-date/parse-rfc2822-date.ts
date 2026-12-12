import { typeError } from "../utils/error.util.js";
import { parseRFC2822Text } from "../utils/rfc2822.util.js";

/**
 * Parses an email date header.
 *
 * The weekday and the seconds are optional, and a weekday that is not the
 * day of the date returns `undefined`. Numeric offsets and the obsolete
 * zone names are accepted, and comments in parentheses after the zone are
 * ignored. Text that does not match returns `undefined`.
 *
 * @throws {@link TypeError} When `value` is not a string.
 * @example
 * parseRFC2822Date("Thu, 26 Nov 2026 03:30:00 +0530")?.toISOString(); // "2026-11-25T22:00:00.000Z"
 */
export function parseRFC2822Date(value: string): Date | undefined {
    if (typeof value !== "string") {
        throw typeError({
            functionName: "parseRFC2822Date",
            argumentName: "value",
            requirement: "a string",
            value,
        });
    }

    const instant = parseRFC2822Text(value);
    return instant === undefined ? undefined : new Date(instant);
}
