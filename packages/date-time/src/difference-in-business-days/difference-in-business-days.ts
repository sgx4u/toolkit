import {
    businessDaysBetween,
    resolveBusinessCalendar,
} from "../utils/business.util.js";
import { readDateInput } from "../utils/date-input.util.js";
import type { DifferenceInBusinessDaysArgumentsType } from "./difference-in-business-days.type.js";

/**
 * Counts business days in `[earlier, later)` by calendar day.
 *
 * The calendar day of `later` is excluded. The result is negative when
 * `later` is before `earlier`.
 *
 * @returns The signed count, or `undefined` when either date is not usable.
 * @throws {@link RangeError} When `workingDays` has no weekday, or `workingDays`, `businessHours`, `holidays`, or `timeZone` is invalid.
 * @example
 * differenceInBusinessDays({
 *   later: "2026-11-30T00:00:00Z",
 *   earlier: "2026-11-27T00:00:00Z",
 *   timeZone: "UTC",
 * }); // 1
 */
export function differenceInBusinessDays({
    later,
    earlier,
    workingDays,
    businessHours,
    holidays,
    timeZone,
}: DifferenceInBusinessDaysArgumentsType): number | undefined {
    const resolved = resolveBusinessCalendar({
        functionName: "differenceInBusinessDays",
        workingDays,
        businessHours,
        holidays,
        timeZone,
    });
    const laterInstant = readDateInput({
        functionName: "differenceInBusinessDays",
        value: later,
        timeZone: resolved.timeZone,
    });
    const earlierInstant = readDateInput({
        functionName: "differenceInBusinessDays",
        value: earlier,
        timeZone: resolved.timeZone,
    });

    if (laterInstant === undefined || earlierInstant === undefined) {
        return undefined;
    }

    return businessDaysBetween({
        functionName: "differenceInBusinessDays",
        laterEpoch: laterInstant.getTime(),
        earlierEpoch: earlierInstant.getTime(),
        calendar: resolved,
    });
}
