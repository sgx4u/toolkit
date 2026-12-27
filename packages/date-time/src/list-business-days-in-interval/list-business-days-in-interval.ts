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
 * The interval is half-open, so a business day that starts at `end` is not
 * included, and an empty interval overlaps no day. Weekend days and
 * holidays are omitted, and so is a day the zone skipped, such as
 * 2011-12-30 in `Pacific/Apia`. A date-only `start` or `end` is midnight in
 * `timeZone`. The result is oldest first. A day that starts before the
 * range of `Date` is left out. With an empty `workingDays`, the result is
 * an empty array. An interval that is not usable, a calendar that cannot be
 * used, or more than 100000 matching days gives `undefined`. The input is
 * not mutated.
 *
 * @returns A new array, oldest first, or `undefined` when the call has no usable answer.
 * @example
 * listBusinessDaysInInterval({
 *     start: new Date("2026-11-27T00:00:00Z"),
 *     end: new Date("2026-11-30T00:00:00Z"),
 *     timeZone: "UTC",
 * })?.map((date) => date.toISOString()); // ["2026-11-27T00:00:00.000Z"]
 * @example
 * listBusinessDaysInInterval({
 *     start: new Date("2026-11-27T00:00:00Z"),
 *     end: new Date("2026-12-01T00:00:00Z"),
 *     timeZone: "UTC",
 * })?.map((date) => date.toISOString()); // ["2026-11-27T00:00:00.000Z", "2026-11-30T00:00:00.000Z"]
 * @example
 * listBusinessDaysInInterval({
 *     start: new Date("2026-11-27T00:00:00Z"),
 *     end: new Date("2026-12-01T00:00:00Z"),
 *     timeZone: "UTC",
 *     holidays: ["2026-11-27"],
 * })?.length; // 1
 * @see {@link isBusinessDay} Reports whether one calendar day is open.
 * @see {@link getNextBusinessDay} Finds the next open day.
 * @see {@link listDatesInInterval} Lists every calendar day in a range.
 * @see {@link getPreviousBusinessDay} Returns the start of the previous business day.
 */
export function listBusinessDaysInInterval(
    listBusinessDaysInIntervalArguments: ListBusinessDaysInIntervalArgumentsType,
): Date[] | undefined {
    const { start, end, workingDays, businessHours, holidays, timeZone } =
        listBusinessDaysInIntervalArguments;
    const calendar = resolveBusinessCalendar({
        workingDays,
        businessHours,
        holidays,
        timeZone,
    });
    if (calendar === undefined) return undefined;

    const checked = readIntervalOrUndefined({
        value: { start, end },
        timeZone: calendar.timeZone,
    });
    if (checked === undefined) return undefined;

    const starts = businessDayStarts({
        startEpoch: checked.start.getTime(),
        endEpoch: checked.end.getTime(),
        calendar,
        limit: maximumResultCount,
    });
    if (starts === undefined) return undefined;

    return starts.map((dayStart) => new Date(dayStart));
}
