import type { DurationType } from "../types/duration.type.js";
import { readDuration } from "../utils/duration.util.js";
import { formatIsoDurationText } from "../utils/duration-text.util.js";

/**
 * Formats a duration as an ISO 8601 duration.
 *
 * A zero duration is `PT0S`. One week is `P1W`. Milliseconds are written as
 * a fraction of the seconds, without float noise, and the text reads back
 * to the same length with `parseIsoDuration`. Mixed signs, a duration that
 * is not usable, or a field too large to write without an exponent, such as
 * `1e21`, give `undefined`.
 *
 * @returns The ISO text, or `undefined` when `duration` is not usable or ISO 8601 has no text for it.
 * @example
 * formatIsoDuration({ hours: 1, minutes: 30 }) // "PT1H30M"
 * formatIsoDuration({}) // "PT0S"
 * formatIsoDuration({ days: -1, hours: -2 }) // "-P1DT2H"
 * formatIsoDuration({ years: 1, months: 2, days: 29 }) // "P1Y2M29D"
 * @see {@link parseIsoDuration} Reads an ISO 8601 duration.
 * @see {@link formatDuration} Writes the duration for people.
 * @see {@link formatDurationCompact} Formats a duration with compact unit symbols such as `1h 30m`.
 */
export function formatIsoDuration(duration: DurationType): string | undefined {
    const checked = readDuration(duration);
    if (checked === undefined) return undefined;

    return formatIsoDurationText(checked);
}
