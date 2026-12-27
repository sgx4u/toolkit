import type { TimeOfDayType } from "../types/time.type.js";
import { MILLISECONDS_PER_DAY } from "../constants/time.constant.js";
import { clockMilliseconds, readDuration } from "../utils/duration.util.js";
import { timeOfDayFromMilliseconds } from "../utils/gregorian.util.js";
import { readTimeOfDay } from "../utils/time-of-day.util.js";
import type { AddToTimeOfDayArgumentsType } from "./add-to-time-of-day.type.js";

/**
 * Adds a duration to a time of day, wrapping past midnight.
 *
 * Months and years have no answer because a time of day has no calendar
 * date. Weeks and days become part of `dayOffset`. A fraction of a
 * millisecond is rounded. The wrap uses a 24-hour day of 86,400,000
 * milliseconds. A negative duration crosses backward. A `time` or
 * `duration` that is not usable, or a length past 2^53 milliseconds, is
 * `undefined`.
 *
 * @returns The wrapped time and how many calendar days were crossed, or `undefined` when the time cannot be moved.
 * @example
 * addToTimeOfDay({
 *     time: { hour: 23, minute: 30, second: 0, millisecond: 0 },
 *     duration: { hours: 2 },
 * }) // { time: { hour: 1, minute: 30, second: 0, millisecond: 0 }, dayOffset: 1 }
 * @see {@link formatTimeOfDay} Writes the resulting time.
 * @see {@link compareTimesOfDay} Orders two times of day.
 */
export function addToTimeOfDay(
    addToTimeOfDayArguments: AddToTimeOfDayArgumentsType,
): { time: TimeOfDayType; dayOffset: number } | undefined {
    const { time, duration } = addToTimeOfDayArguments;
    const checked = readDuration(duration);
    if (checked === undefined) return undefined;

    if ((checked.years ?? 0) !== 0 || (checked.months ?? 0) !== 0) {
        return undefined;
    }

    const timeValue = readTimeOfDay(time);
    if (timeValue === undefined) return undefined;

    const total =
        timeValue +
        Math.round(clockMilliseconds(checked)) +
        (checked.days ?? 0) * MILLISECONDS_PER_DAY +
        (checked.weeks ?? 0) * 7 * MILLISECONDS_PER_DAY;
    if (!Number.isSafeInteger(total)) return undefined;

    const dayOffset = Math.floor(total / MILLISECONDS_PER_DAY);
    const remainder = total - dayOffset * MILLISECONDS_PER_DAY;

    return { time: timeOfDayFromMilliseconds(remainder), dayOffset };
}
