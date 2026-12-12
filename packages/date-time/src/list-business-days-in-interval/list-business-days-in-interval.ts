import { rangeError } from "../utils/error.util.js";
import {
    businessDayStarts,
    resolveBusinessCalendar,
} from "../utils/business.util.js";
import { readIntervalOrUndefined } from "../utils/interval.util.js";
import type { ListBusinessDaysInIntervalArgumentsType } from "./list-business-days-in-interval.type.js";

const maximumResultCount = 100_000;

/**
 * Lists the start of each business day that overlaps an interval.
 *
 * The interval is half-open, so an empty one overlaps no day. A date-only
 * `start` or `end` is midnight in `timeZone`.
 *
 * @returns A new array, oldest first, or `undefined` when the interval is not usable.
 * @throws {@link RangeError} When the result would exceed 100000 days, or `workingDays`, `businessHours`, `holidays`, or `timeZone` is invalid.
 * @example
 * listBusinessDaysInInterval({
 *   start: new Date("2026-11-27T00:00:00Z"),
 *   end: new Date("2026-11-30T00:00:00Z"),
 *   timeZone: "UTC",
 * })?.length; // 1
 */
export function listBusinessDaysInInterval({
    start,
    end,
    workingDays,
    businessHours,
    holidays,
    timeZone,
}: ListBusinessDaysInIntervalArgumentsType): Date[] | undefined {
    const resolved = resolveBusinessCalendar({
        functionName: "listBusinessDaysInInterval",
        workingDays,
        businessHours,
        holidays,
        timeZone,
    });
    const checked = readIntervalOrUndefined({
        functionName: "listBusinessDaysInInterval",
        value: { start, end },
        timeZone: resolved.timeZone,
    });
    if (checked === undefined) return undefined;

    const starts = businessDayStarts({
        startEpoch: checked.start.getTime(),
        endEpoch: checked.end.getTime(),
        calendar: resolved,
        limit: maximumResultCount,
    });
    if (starts === undefined) {
        throw rangeError({
            functionName: "listBusinessDaysInInterval",
            argumentName: "interval",
            requirement: "at most 100000 business days",
            value: { start, end },
        });
    }

    return starts.map((dayStart) => new Date(dayStart));
}
