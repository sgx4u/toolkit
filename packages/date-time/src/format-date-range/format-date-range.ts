import { readDateInput } from "../utils/date-input.util.js";
import { createStyledFormatter } from "../utils/locale.util.js";
import { resolveTimeZone } from "../utils/time-zone.util.js";
import type { FormatDateRangeArgumentsType } from "./format-date-range.type.js";

/**
 * Formats two dates as a range, collapsing shared parts.
 *
 * The text comes from `Intl.DateTimeFormat.prototype.formatRange`. The
 * calendar is Gregorian unless `calendar` names another.
 *
 * @returns The localized range, or `undefined` when either date is not usable or `start` is after `end`.
 * @throws {@link TypeError} When an option has the wrong type.
 * @throws {@link RangeError} When the zone, the locale, a style, the calendar, the numbering system, or the hour cycle is unusable.
 * @example
 * formatDateRange({
 *   start: "2026-01-03T00:00:00Z",
 *   end: "2026-01-05T00:00:00Z",
 *   timeZone: "UTC",
 *   locale: "en-US",
 * });
 */
export function formatDateRange({
    start,
    end,
    timeZone,
    locale,
    timeStyle,
    dateStyle,
    calendar,
    numberingSystem,
    hourCycle,
}: FormatDateRangeArgumentsType): string | undefined {
    const zone = resolveTimeZone({ functionName: "formatDateRange", timeZone });
    const formatter = createStyledFormatter({
        functionName: "formatDateRange",
        timeZone: zone,
        locale,
        timeStyle,
        dateStyle,
        calendar,
        numberingSystem,
        hourCycle,
    });
    const startDate = readDateInput({
        functionName: "formatDateRange",
        value: start,
        timeZone: zone,
    });
    const endDate = readDateInput({
        functionName: "formatDateRange",
        value: end,
        timeZone: zone,
    });
    if (
        startDate === undefined ||
        endDate === undefined ||
        startDate.getTime() > endDate.getTime()
    ) {
        return undefined;
    }

    return formatter.formatRange(startDate, endDate);
}
