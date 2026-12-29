import { calendarBoundariesBetween } from "../utils/arithmetic.util.js";
import { isArgumentsObject } from "../utils/arguments.util.js";
import { readDateInput, readNowInput } from "../utils/date-input.util.js";
import { formatCalendarText } from "../utils/iso.util.js";
import { readDateParts, resolveTimeZone } from "../utils/time-zone.util.js";
import type { DateInputType } from "../types/date-input.type.js";
import type {
    GetRelativeDateGroupArgumentsType,
    RelativeDateGroupType,
} from "./get-relative-date-group.type.js";

/**
 * Returns the group a list of chats or emails puts a date under.
 *
 * The call takes the date itself or one arguments object. `now` defaults to
 * the current time. Groups follow calendar days in `timeZone`, so the group changes at
 * local midnight. A later calendar day than `now` is `"future"`. The
 * same day is `"today"`. The previous day is `"yesterday"`. Two through
 * seven calendar days before `now` are `"previous7Days"`. Eight through
 * thirty are `"previous30Days"`. An older date is its month as `YYYY-MM`
 * in the zone. The keys work with `groupBy`; the caller writes the
 * labels, for example with `formatDate`. An unusable date, `now`, or
 * zone gives `undefined`. The inputs are not mutated.
 *
 * @returns The group key, or `undefined` when the call has no usable answer.
 * @example
 * getRelativeDateGroup({
 *     date: "2026-11-26T18:00:00Z",
 *     now: "2026-11-26T12:00:00Z",
 *     timeZone: "UTC",
 * }) // "today"
 * getRelativeDateGroup({
 *     date: "2026-11-20T12:00:00Z",
 *     now: "2026-11-26T12:00:00Z",
 *     timeZone: "UTC",
 * }) // "previous7Days"
 * getRelativeDateGroup({
 *     date: "2026-10-01T12:00:00Z",
 *     now: "2026-11-26T12:00:00Z",
 *     timeZone: "UTC",
 * }) // "2026-10"
 * @see {@link isToday} Reports whether a date falls on today's calendar day.
 * @see {@link isYesterday} Reports whether a date falls on the previous calendar day.
 * @see {@link formatRelativeCalendarDay} Formats a nearby day for a person to read.
 * @see {@link differenceInCalendarUnit} Counts the calendar days between two dates.
 * @see {@link formatIsoDate} Writes the calendar date as `YYYY-MM-DD`.
 */
export function getRelativeDateGroup(
    input: DateInputType | GetRelativeDateGroupArgumentsType,
): RelativeDateGroupType | undefined {
    const { date, now, timeZone }: GetRelativeDateGroupArgumentsType =
        isArgumentsObject(input) ? input : { date: input };
    const zone = resolveTimeZone({ timeZone });
    if (zone === undefined) return undefined;

    const instant = readDateInput({ value: date, timeZone: zone });
    const reference = readNowInput({ now, timeZone: zone });
    if (instant === undefined || reference === undefined) return undefined;

    const dayDifference = calendarBoundariesBetween({
        laterEpoch: instant.getTime(),
        earlierEpoch: reference.getTime(),
        unit: "day",
        timeZone: zone,
        weekStartsOn: 1,
    });
    if (dayDifference > 0) return "future";
    if (dayDifference === 0) return "today";
    if (dayDifference === -1) return "yesterday";
    if (dayDifference >= -7) return "previous7Days";
    if (dayDifference >= -30) return "previous30Days";

    const parts = readDateParts({
        epochMilliseconds: instant.getTime(),
        timeZone: zone,
    });

    return formatCalendarText(parts).slice(0, -3);
}
