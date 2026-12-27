import {
    businessDaysBetween,
    resolveBusinessCalendar,
} from "../utils/business.util.js";
import { readDateInput } from "../utils/date-input.util.js";
import type { DifferenceInBusinessDaysArgumentsType } from "./difference-in-business-days.type.js";

/**
 * Counts business days in `[earlier, later)` by calendar day.
 *
 * The count runs from the calendar day of the instant that comes first up
 * to, not including, the day of the other one. The result is negative when
 * `later` is before `earlier`. Identical instants give `0`. A holiday in
 * the range is skipped, and so is a day the zone never had, such as
 * 2011-12-30 in `Pacific/Apia`. Days are counted with whole weeks, so any
 * range costs the same. A date that is not usable, a calendar that cannot
 * be used, or no working weekday gives `undefined`.
 *
 * @returns The signed count, or `undefined` when the call has no usable answer.
 * @example
 * differenceInBusinessDays({
 *     later: "2026-11-30T00:00:00Z",
 *     earlier: "2026-11-27T00:00:00Z",
 *     timeZone: "UTC",
 * }); // 1
 * @example
 * differenceInBusinessDays({
 *     later: "2026-11-27T00:00:00Z",
 *     earlier: "2026-11-30T00:00:00Z",
 *     timeZone: "UTC",
 * }); // -1
 * @example
 * differenceInBusinessDays({
 *     later: "2024-03-01T00:00:00Z",
 *     earlier: "2024-02-28T00:00:00Z",
 *     timeZone: "UTC",
 * }); // 2
 * @see {@link addBusinessDays} Moves a date by business days.
 * @see {@link differenceInBusinessHours} Measures open hours between two instants.
 * @see {@link isBusinessDay} Reports whether one calendar day is open.
 */
export function differenceInBusinessDays(
    differenceInBusinessDaysArguments: DifferenceInBusinessDaysArgumentsType,
): number | undefined {
    const { later, earlier, workingDays, businessHours, holidays, timeZone } =
        differenceInBusinessDaysArguments;
    const calendar = resolveBusinessCalendar({
        requireWorkingDay: true,
        workingDays,
        businessHours,
        holidays,
        timeZone,
    });
    if (calendar === undefined) return undefined;

    const laterInstant = readDateInput({
        value: later,
        timeZone: calendar.timeZone,
    });
    const earlierInstant = readDateInput({
        value: earlier,
        timeZone: calendar.timeZone,
    });
    if (laterInstant === undefined || earlierInstant === undefined) {
        return undefined;
    }

    return businessDaysBetween({
        laterEpoch: laterInstant.getTime(),
        earlierEpoch: earlierInstant.getTime(),
        calendar,
    });
}
