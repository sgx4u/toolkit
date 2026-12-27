import type { TimeOfDayType } from "../types/time.type.js";
import { parseTimeText } from "../utils/time-of-day.util.js";

/**
 * Parses a time of day.
 *
 * Accepted forms are `H:mm`, `HH:mm`, `HH:mm:ss`, `HH:mm:ss.SSS`, and
 * 12-hour forms with `am` or `pm`, which may be an hour alone, such as
 * `9 pm`. The marker may have any case, an optional space, and optional
 * dots. `12:00 am` is hour `0` and `12:00 pm`
 * is hour `12`. `24:00` is not a time of day. A minute or second above
 * `59`, and an hour outside `0`–`23` (or `1`–`12` with a marker), do not
 * match. The result is a time of day with no date and no time zone. Text
 * that does not match is `undefined`.
 *
 * @returns The time, or `undefined` when the text does not match.
 * @example
 * parseTimeOfDay("09:30") // { hour: 9, minute: 30, second: 0, millisecond: 0 }
 * parseTimeOfDay("21:30:15.250") // { hour: 21, minute: 30, second: 15, millisecond: 250 }
 * parseTimeOfDay("9:30 pm") // { hour: 21, minute: 30, second: 0, millisecond: 0 }
 * parseTimeOfDay("9am") // { hour: 9, minute: 0, second: 0, millisecond: 0 }
 * parseTimeOfDay("12:00 a.m.") // { hour: 0, minute: 0, second: 0, millisecond: 0 }
 * @see {@link formatTimeOfDay} Writes a time of day in a locale.
 * @see {@link getTimeOfDay} Reads the wall-clock time of a date.
 * @see {@link isTimeOfDayInRange} Tests a daily window.
 */
export function parseTimeOfDay(value: string): TimeOfDayType | undefined {
    return parseTimeText(value);
}
