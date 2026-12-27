import type { DurationType } from "../types/duration.type.js";
import { parseIsoDurationText } from "../utils/duration-text.util.js";

/**
 * Parses an ISO 8601 duration such as `P1Y2M3DT4H5M6.5S`.
 *
 * Text that does not match is `undefined`. `P`, `PT`, `-P`, `-PT`, and a
 * `T` with nothing after it, such as `P1DT`, do not match. A fraction is
 * allowed only on the last component, and only on hours, minutes, or
 * seconds, so `P1.5Y`, `P1.5D`, and `PT1.5H30M` do not match. The fraction
 * may follow a dot or a comma. A leading `-` negates every field, and a
 * zero field stays `0`, never `-0`. Leading or trailing spaces do not
 * match.
 *
 * @returns The duration, or `undefined` when the text does not match.
 * @example
 * parseIsoDuration("PT1H30M") // { hours: 1, minutes: 30 }
 * parseIsoDuration("P1Y2M3DT4H5M6.5S") // { years: 1, months: 2, days: 3, hours: 4, minutes: 5, seconds: 6.5 }
 * parseIsoDuration("-P1D") // { days: -1 }
 * parseIsoDuration("P") // undefined
 * @see {@link formatIsoDuration} Writes a duration as ISO 8601 text.
 * @see {@link parseDurationText} Reads English duration text.
 * @see {@link addDuration} Adds the parsed duration to a date.
 */
export function parseIsoDuration(value: string): DurationType | undefined {
    return parseIsoDurationText(value);
}
