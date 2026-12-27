import {
    businessHoursBetween,
    resolveBusinessCalendar,
} from "../utils/business.util.js";
import { readDateInput } from "../utils/date-input.util.js";
import type { DifferenceInBusinessHoursArgumentsType } from "./difference-in-business-hours.type.js";

/**
 * Returns the working hours between two dates.
 *
 * Only time inside working hours counts. Time before the window, after it,
 * or on a weekend is zero. A window that continues past midnight stops at
 * midnight when the next day is closed. The result is fractional and is
 * negative when `later` is before `earlier`. Identical instants give `0`.
 * A window is read on the wall clock. A boundary that a clock change skips
 * moves to the end of the gap, so a window inside the gap is empty. A
 * boundary in a repeated hour is its earlier occurrence. A span that
 * touches more than 25000 working days, with the days it starts and ends on,
 * a date that is not usable, a calendar that
 * cannot be used, or no working weekday gives `undefined`.
 *
 * @returns Signed hours, or `undefined` when the call has no usable answer.
 * @example
 * differenceInBusinessHours({
 *     later: "2026-11-27T10:00:00Z",
 *     earlier: "2026-11-26T16:00:00Z",
 *     timeZone: "UTC",
 * }); // 2
 * @example
 * differenceInBusinessHours({
 *     later: "2026-11-26T09:00:00Z",
 *     earlier: "2026-11-26T08:00:00Z",
 *     timeZone: "UTC",
 * }); // 0
 * @example
 * differenceInBusinessHours({
 *     later: "2024-02-29T10:00:00Z",
 *     earlier: "2024-02-29T09:30:00Z",
 *     timeZone: "UTC",
 * }); // 0.5
 * @see {@link addBusinessHours} Adds a clock duration of working time.
 * @see {@link differenceInBusinessDays} Counts business days.
 * @see {@link isWithinBusinessHours} Reports whether an instant is inside an open window.
 */
export function differenceInBusinessHours(
    differenceInBusinessHoursArguments: DifferenceInBusinessHoursArgumentsType,
): number | undefined {
    const { later, earlier, workingDays, businessHours, holidays, timeZone } =
        differenceInBusinessHoursArguments;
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

    return businessHoursBetween({
        laterEpoch: laterInstant.getTime(),
        earlierEpoch: earlierInstant.getTime(),
        calendar,
    });
}
