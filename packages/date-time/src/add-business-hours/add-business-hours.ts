import { readDateInput } from "../utils/date-input.util.js";
import {
    addBusinessMilliseconds,
    resolveBusinessCalendar,
} from "../utils/business.util.js";
import {
    clockMilliseconds,
    hasCalendarUnits,
    readDuration,
} from "../utils/duration.util.js";
import { rangeError } from "../utils/error.util.js";
import type { AddBusinessHoursArgumentsType } from "./add-business-hours.type.js";

/**
 * Adds working time, skipping nights, weekends, and holidays.
 *
 * Only clock units are accepted. A start outside working hours begins at
 * the next opening when the duration is positive, or at the end of the
 * previous opening when it is negative.
 *
 * The move stops after 25000 working days, and a longer move throws.
 *
 * @returns A new `Date`, or `undefined` when `date` or `duration` is not usable or the result is outside the range of `Date`.
 * @throws {@link RangeError} When the duration contains a calendar unit, `workingDays` has no weekday, the move needs more than 25000 working days, or `workingDays`, `businessHours`, `holidays`, or `timeZone` is invalid.
 * @example
 * addBusinessHours({
 *   date: "2026-11-26T16:00:00Z",
 *   duration: { hours: 2 },
 *   timeZone: "UTC",
 * })?.toISOString(); // "2026-11-27T10:00:00.000Z"
 */
export function addBusinessHours({
    date,
    duration,
    workingDays,
    businessHours,
    holidays,
    timeZone,
}: AddBusinessHoursArgumentsType): Date | undefined {
    const resolved = resolveBusinessCalendar({
        functionName: "addBusinessHours",
        requireWorkingDay: true,
        workingDays,
        businessHours,
        holidays,
        timeZone,
    });
    const checked = readDuration(duration);
    if (checked !== undefined && hasCalendarUnits(checked)) {
        throw rangeError({
            functionName: "addBusinessHours",
            argumentName: "duration",
            requirement: "clock units only",
            value: duration,
        });
    }

    const start = readDateInput({
        functionName: "addBusinessHours",
        value: date,
        timeZone: resolved.timeZone,
    });
    if (start === undefined || checked === undefined) return undefined;

    const result = addBusinessMilliseconds({
        functionName: "addBusinessHours",
        epochMilliseconds: start.getTime(),
        milliseconds: clockMilliseconds(checked),
        calendar: resolved,
    });

    return result === undefined ? undefined : new Date(result);
}
