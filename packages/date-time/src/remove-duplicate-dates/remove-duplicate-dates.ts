import { startOfInstant } from "../utils/arithmetic.util.js";
import { isArgumentsObject } from "../utils/arguments.util.js";
import { readDateList } from "../utils/compare.util.js";
import { resolveTimeZone } from "../utils/time-zone.util.js";
import type { DateInputType } from "../types/date-input.type.js";
import type { RemoveDuplicateDatesArgumentsType } from "./remove-duplicate-dates.type.js";

/**
 * Returns the first date of each unit, in input order.
 *
 * The call takes the list itself or one arguments object; an argument that is
 * an array is the list. Later dates that fall in a unit already seen are
 * dropped. The input array is not changed, and each result is a new `Date`.
 * The unit is a wall-clock unit in `timeZone`. A daylight-saving day is still
 * one calendar day. On 2024-03-10 in `America/New_York`, 1:30 and 3:30 local
 * (`06:30Z` and `07:30Z`) share a day because 2:00 does not exist, so the
 * second instant is dropped. An entry that is not a real date, or an unusable
 * `timeZone`, gives `undefined`.
 *
 * @returns A new array of new `Date` objects, or `undefined` when `dates` contains an unusable date.
 * @example
 * removeDuplicateDates({ dates: ["2024-06-15T01:00:00Z", "2024-06-15T20:00:00Z", "2024-06-16T00:00:00Z"], unit: "day", timeZone: "UTC" })?.map((date) => date.toISOString()) // ["2024-06-15T01:00:00.000Z", "2024-06-16T00:00:00.000Z"]
 * removeDuplicateDates({ dates: ["2024-01-01T00:00:00Z", "2024-01-01T00:00:00Z"] })?.length // 1
 * removeDuplicateDates({ dates: ["2024-03-10T06:30:00Z", "2024-03-10T07:30:00Z"], unit: "day", timeZone: "America/New_York" })?.map((date) => date.toISOString()) // ["2024-03-10T06:30:00.000Z"]
 * @see {@link sortDates} Returns dates in time order.
 * @see {@link isSameUnit} Reports whether two dates share a unit.
 * @see {@link startOfUnit} Returns the start of the unit used as the key.
 * @see {@link getDateStreak} Counts consecutive active calendar days.
 */
export function removeDuplicateDates(
    input: readonly DateInputType[] | RemoveDuplicateDatesArgumentsType,
): Date[] | undefined {
    const {
        dates,
        unit = "millisecond",
        timeZone,
        weekStartsOn = 1,
    }: RemoveDuplicateDatesArgumentsType = isArgumentsObject(input)
        ? input
        : { dates: input };
    const zone = resolveTimeZone({ timeZone });
    if (zone === undefined) return undefined;

    const list = readDateList({ values: dates, timeZone: zone });
    if (list === undefined) return undefined;

    const seen = new Set<number>();
    const unique: Date[] = [];
    for (const date of list) {
        const key = startOfInstant({
            epochMilliseconds: date.getTime(),
            unit,
            timeZone: zone,
            weekStartsOn,
        });
        if (seen.has(key)) continue;

        seen.add(key);
        unique.push(date);
    }

    return unique;
}
