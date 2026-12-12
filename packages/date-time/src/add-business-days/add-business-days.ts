import {
    addBusinessInstant,
    resolveBusinessCalendar,
} from "../utils/business.util.js";
import { readDateInput } from "../utils/date-input.util.js";
import type { AddBusinessDaysArgumentsType } from "./add-business-days.type.js";

/**
 * Moves a date by a number of business days, keeping the time of day.
 *
 * Zero returns the same instant. A negative amount moves backward. A start
 * on a weekend or holiday does not count; the first step lands on the next
 * business day in that direction.
 *
 * Only the calendar day moves. The wall-clock time of the start is applied
 * on the final day, so a day with a clock change does not shift the time
 * for good. A date-only `holidays` entry is that day in `timeZone`.
 *
 * @returns A new `Date`, or `undefined` when `date` or `amount` is not usable or the result is outside the range of `Date`.
 * @throws {@link RangeError} When `workingDays` has no weekday, or `workingDays`, `businessHours`, `holidays`, or `timeZone` is invalid.
 * @example
 * addBusinessDays({
 *   date: "2026-11-27T15:00:00Z",
 *   amount: 1,
 *   timeZone: "UTC",
 * })?.toISOString(); // "2026-11-30T15:00:00.000Z"
 */
export function addBusinessDays({
    date,
    amount,
    workingDays,
    businessHours,
    holidays,
    timeZone,
}: AddBusinessDaysArgumentsType): Date | undefined {
    const resolved = resolveBusinessCalendar({
        functionName: "addBusinessDays",
        workingDays,
        businessHours,
        holidays,
        timeZone,
    });

    if (typeof amount !== "number" || !Number.isInteger(amount)) {
        return undefined;
    }

    const start = readDateInput({
        functionName: "addBusinessDays",
        value: date,
        timeZone: resolved.timeZone,
    });
    if (start === undefined) return undefined;

    const result = addBusinessInstant({
        functionName: "addBusinessDays",
        epochMilliseconds: start.getTime(),
        amount,
        calendar: resolved,
    });

    return result === undefined ? undefined : new Date(result);
}
