import { readDateInput } from "../utils/date-input.util.js";
import {
    nextBusinessOpening,
    resolveBusinessCalendar,
} from "../utils/business.util.js";
import type { GetNextBusinessHoursStartArgumentsType } from "./get-next-business-hours-start.type.js";

/**
 * Returns the date itself when it is inside working hours, otherwise the next opening.
 *
 * @returns A new `Date`, or `undefined` when `date` is not usable or the opening is outside the range of `Date`.
 * @throws {@link RangeError} When `workingDays` has no weekday, no opening follows within 25000 working days, or `workingDays`, `businessHours`, `holidays`, or `timeZone` is invalid.
 * @example
 * getNextBusinessHoursStart({ date: "2026-11-26T08:00:00Z", timeZone: "UTC" })?.toISOString(); // "2026-11-26T09:00:00.000Z"
 */
export function getNextBusinessHoursStart({
    date,
    workingDays,
    businessHours,
    holidays,
    timeZone,
}: GetNextBusinessHoursStartArgumentsType): Date | undefined {
    const resolved = resolveBusinessCalendar({
        functionName: "getNextBusinessHoursStart",
        requireWorkingDay: true,
        workingDays,
        businessHours,
        holidays,
        timeZone,
    });
    const instant = readDateInput({
        functionName: "getNextBusinessHoursStart",
        value: date,
        timeZone: resolved.timeZone,
    });
    if (instant === undefined) return undefined;

    const opening = nextBusinessOpening({
        functionName: "getNextBusinessHoursStart",
        epochMilliseconds: instant.getTime(),
        calendar: resolved,
    });

    return opening === undefined ? undefined : new Date(opening);
}
