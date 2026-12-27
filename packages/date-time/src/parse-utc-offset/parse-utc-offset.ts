import { parseOffsetText } from "../utils/offset-text.util.js";

/**
 * Parses a UTC offset into minutes.
 *
 * `Z` and `z` are zero. Accepted forms are `±HH:mm`, `±HHmm`, `±HH`, and
 * the forms with seconds, `±HH:mm:ss` and `±HHmmss`, which give a fraction
 * of a minute. `+5:30`, a bare `05:30`, `UTC`, surrounding spaces, and an
 * hour, minute or second past the clock range give `undefined`. The result
 * is a fixed number of minutes east of UTC. The input is not mutated.
 *
 * @returns Minutes east of UTC, or `undefined` when the text does not match.
 * @example
 * parseUtcOffset("Z"); // 0
 * parseUtcOffset("+05:30"); // 330
 * parseUtcOffset("+05"); // 300
 * parseUtcOffset("-08:00"); // -480
 * @see {@link formatUtcOffset} Writes minutes as offset text.
 * @see {@link getUtcOffset} Reads the offset of an instant in a zone.
 */
export function parseUtcOffset(value: string): number | undefined {
    return parseOffsetText(value);
}
