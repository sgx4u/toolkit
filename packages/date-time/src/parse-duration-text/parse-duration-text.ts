import type { DurationType } from "../types/duration.type.js";
import { isDurationValue } from "../utils/duration.util.js";
import { parseDurationWords } from "../utils/duration-text.util.js";

/**
 * Parses English duration text.
 *
 * Text that does not match is `undefined`, including an empty string and a
 * phrase with no known unit. Units may repeat, may appear in any order,
 * and may have a comma or `and` between them. A number may group its
 * thousands with commas, as in `1,500 seconds`.
 * A leading `-` negates every field, and may be repeated before each later
 * unit, as in `-1h -30m`. `H:mm:ss` and `mm:ss` are accepted.
 * Seconds above 59, and minutes above 59 after hours, do not match, while
 * `90:00` is 90 minutes. A fraction is allowed on a clock field when that
 * field is the smallest non-zero one. A fraction on a calendar field does
 * not match.
 *
 * @returns The duration, or `undefined` when the text does not match.
 * @example
 * parseDurationText("1h 30m") // { hours: 1, minutes: 30 }
 * parseDurationText("2 days 3 hours") // { days: 2, hours: 3 }
 * parseDurationText("1 hour and 30 minutes") // { hours: 1, minutes: 30 }
 * parseDurationText("-1.5 hours") // { hours: -1.5 }
 * parseDurationText("-1h -30m") // { hours: -1, minutes: -30 }
 * parseDurationText("1,500 seconds") // { seconds: 1500 }
 * parseDurationText("1:30:00") // { hours: 1, minutes: 30, seconds: 0 }
 * @see {@link parseIsoDuration} Reads an ISO 8601 duration.
 * @see {@link formatDuration} Writes a duration as words.
 * @see {@link formatDurationCompact} Writes compact unit symbols.
 */
export function parseDurationText(value: string): DurationType | undefined {
    const duration = parseDurationWords(value);
    if (duration === undefined || !isDurationValue(duration)) return undefined;

    return duration;
}
