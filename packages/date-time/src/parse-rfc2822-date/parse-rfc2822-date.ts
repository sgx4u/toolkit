import { parseRfc2822Text } from "../utils/rfc2822.util.js";

/**
 * Parses an email date header.
 *
 * The weekday and the seconds are optional, and a weekday that is not the
 * day of the date gives `undefined`. Numeric offsets and the obsolete
 * zone names are accepted, and comments in parentheses after the zone are
 * ignored. A nested comment, a military zone letter, a leap second, an
 * impossible day, and text that does not match give `undefined`. A
 * two-digit year from `00` through `49` is 2000 through 2049, and `50`
 * through `99` is 1950 through 1999. A three-digit year has 1900 added,
 * so `123` is 2023. The offset written in the text places the instant.
 * `-0000` is read as UTC. A comment is accepted only after the zone, in
 * balanced parentheses with no parentheses inside. Several comments in a
 * row are fine.
 *
 * @example
 * parseRfc2822Date("Thu, 26 Nov 2026 03:30:00 +0530")?.toISOString(); // "2026-11-25T22:00:00.000Z"
 * parseRfc2822Date("26 Nov 2026 03:30 +0530")?.toISOString(); // "2026-11-25T22:00:00.000Z"
 * parseRfc2822Date("26 Nov 2026 12:00:00 EST")?.toISOString(); // "2026-11-26T17:00:00.000Z"
 * parseRfc2822Date("30 Feb 2024 00:00:00 GMT"); // undefined
 * @see {@link formatRfc2822Date} Writes an RFC 2822 date with a numeric offset.
 * @see {@link parseHttpDate} Reads an HTTP date in GMT.
 */
export function parseRfc2822Date(value: string): Date | undefined {
    const instant = parseRfc2822Text(value);

    return instant === undefined ? undefined : new Date(instant);
}
