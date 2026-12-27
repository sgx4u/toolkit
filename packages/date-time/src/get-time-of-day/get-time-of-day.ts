import { getDateParts } from "../get-date-parts/get-date-parts.js";
import type { TimeOfDayType } from "../types/time.type.js";
import type { DateInputType } from "../types/date-input.type.js";
import type { GetTimeOfDayArgumentsType } from "./get-time-of-day.type.js";

/**
 * Returns the wall-clock time of a date in a zone.
 *
 * The call takes the date itself or one arguments object. `hour` is 0
 * through 23. A date-only string is midnight in the zone. The date can
 * fall on the next calendar day in a zone ahead of UTC; this function
 * returns only the clock time. A date or `timeZone` that is not usable is
 * `undefined`. An omitted `timeZone` is the system time zone, read on this
 * call.
 *
 * @returns Hour, minute, second, and millisecond, or `undefined` when `date` is not usable.
 * @example
 * getTimeOfDay({
 *     date: "2026-11-25T22:00:00.000Z",
 *     timeZone: "Asia/Kolkata",
 * }) // { hour: 3, minute: 30, second: 0, millisecond: 0 }
 * getTimeOfDay({ date: "2026-11-25T22:00:00.000Z", timeZone: "UTC" }) // { hour: 22, minute: 0, second: 0, millisecond: 0 }
 * getTimeOfDay({ date: "2026-11-25", timeZone: "UTC" }) // { hour: 0, minute: 0, second: 0, millisecond: 0 }
 * @see {@link getDateParts} Reads every wall-clock field of a date.
 * @see {@link isTimeOfDayInRange} Tests membership in a daily range.
 * @see {@link getUtcOffset} Reads the zone offset of an instant.
 * @see {@link formatTimeOfDay} Formats a time of day in a locale.
 * @see {@link parseTimeOfDay} Parses a time of day.
 */
export function getTimeOfDay(
    input: DateInputType | GetTimeOfDayArgumentsType,
): TimeOfDayType | undefined {
    const parts = getDateParts(input);
    if (parts === undefined) return undefined;

    return {
        hour: parts.hour,
        minute: parts.minute,
        second: parts.second,
        millisecond: parts.millisecond,
    };
}
