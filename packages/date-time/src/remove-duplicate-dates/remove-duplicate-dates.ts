import { startOfInstant } from "../utils/arithmetic.util.js";
import { assertDateList } from "../utils/compare.util.js";
import { readDateInput } from "../utils/date-input.util.js";
import {
    resolveTimeZone,
    resolveWeekStartsOn,
} from "../utils/time-zone.util.js";
import { assertTimeUnit } from "../utils/unit.util.js";
import type { RemoveDuplicateDatesArgumentsType } from "./remove-duplicate-dates.type.js";

/**
 * Returns the first date of each unit, in input order.
 *
 * Later dates that fall in a unit already seen are dropped. The input
 * array is not changed.
 *
 * @returns A new array of new `Date` objects, or `undefined` when `dates` contains an unusable date.
 * @throws {@link TypeError} When `dates` is not an array.
 * @throws {@link RangeError} When `unit`, `weekStartsOn`, or `timeZone` is invalid.
 * @example
 * removeDuplicateDates({ dates: ["2024-01-01T00:00:00Z", "2024-01-01T00:00:00Z"] })?.length; // 1
 */
export function removeDuplicateDates({
    dates,
    unit: unitInput = "millisecond",
    timeZone,
    weekStartsOn,
}: RemoveDuplicateDatesArgumentsType): Date[] | undefined {
    const unit = assertTimeUnit({
        functionName: "removeDuplicateDates",
        value: unitInput,
    });
    const zone = resolveTimeZone({
        functionName: "removeDuplicateDates",
        timeZone,
    });
    const weekStart = resolveWeekStartsOn({
        functionName: "removeDuplicateDates",
        weekStartsOn,
    });
    const list = assertDateList({
        functionName: "removeDuplicateDates",
        argumentName: "dates",
        value: dates,
    });

    const seen = new Set<number>();
    const unique: Date[] = [];
    for (const value of list) {
        const date = readDateInput({
            functionName: "removeDuplicateDates",
            value,
            timeZone: zone,
        });
        if (date === undefined) return undefined;

        const key = startOfInstant({
            functionName: "removeDuplicateDates",
            epochMilliseconds: date.getTime(),
            unit,
            timeZone: zone,
            weekStartsOn: weekStart,
        });
        if (seen.has(key)) {
            continue;
        }

        seen.add(key);
        unique.push(date);
    }

    return unique;
}
