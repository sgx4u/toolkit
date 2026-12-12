import type { DurationType } from "../types/duration.type.js";
import { readDuration } from "../utils/duration.util.js";
import { formatIsoDurationText } from "../utils/duration-text.util.js";

/**
 * Formats a duration as an ISO 8601 duration.
 *
 * A zero duration is `PT0S`.
 *
 * Milliseconds are written as a fraction of the seconds, and the text reads
 * back to the same length with `parseIsoDuration`.
 *
 * @returns The ISO text, or `undefined` when `duration` is not usable or ISO 8601 has no text for it, such as a field of 1e21 or more.
 * @example
 * formatIsoDuration({ hours: 1, minutes: 30 }); // "PT1H30M"
 */
export function formatIsoDuration(duration: DurationType): string | undefined {
    const checked = readDuration(duration);
    if (checked === undefined) return undefined;

    return formatIsoDurationText(checked);
}
