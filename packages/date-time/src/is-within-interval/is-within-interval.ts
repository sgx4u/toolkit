import { readDateInput } from "../utils/date-input.util.js";
import { readIntervalOrUndefined } from "../utils/interval.util.js";
import { isUsableTimeZoneOption } from "../utils/time-zone.util.js";
import type { IsWithinIntervalArgumentsType } from "./is-within-interval.type.js";

/**
 * Reports whether a date is inside a half-open interval.
 *
 * The start is included and the end is excluded, so `start <= date < end`
 * and an empty interval contains nothing. A date-only string is midnight
 * in `timeZone`. An interval that is not usable, including one whose end
 * is before its start, returns `false`. A value that is not a real date
 * returns `false`. A `timeZone` the runtime cannot use returns `false`.
 * The inputs are not mutated.
 *
 * @example
 * isWithinInterval({
 *     date: "2026-01-01T12:00:00Z",
 *     interval: {
 *         start: new Date("2026-01-01T00:00:00Z"),
 *         end: new Date("2026-01-02T00:00:00Z"),
 *     },
 * }) // true
 * @example
 * isWithinInterval({
 *     date: "2026-01-01T00:00:00Z",
 *     interval: {
 *         start: new Date("2026-01-01T00:00:00Z"),
 *         end: new Date("2026-01-02T00:00:00Z"),
 *     },
 * }) // true
 * @example
 * isWithinInterval({
 *     date: "2026-01-02T00:00:00Z",
 *     interval: {
 *         start: new Date("2026-01-01T00:00:00Z"),
 *         end: new Date("2026-01-02T00:00:00Z"),
 *     },
 * }) // false
 * @see {@link isValidInterval} Reports whether a value is a usable interval.
 * @see {@link getIntervalIntersection} Returns the shared part of two intervals.
 * @see {@link doesIntervalContain} Reports whether one interval contains another.
 * @see {@link isBetween} Tests whether a date sits between two bounds.
 * @see {@link clampDate} Limits a date to an inclusive range.
 * @see {@link createInterval} Builds a half-open interval from two dates.
 * @see {@link doIntervalsOverlap} Reports whether two half-open intervals share an instant.
 * @see {@link findAvailableSlots} Finds free slots of a fixed length inside a window.
 * @see {@link getFiscalYearInterval} Returns the half-open interval of a fiscal year.
 * @see {@link getIntervalGaps} Returns the uncovered time between intervals.
 * @see {@link listDatesInInterval} Lists the dates inside an interval.
 * @see {@link parseNaturalDateRange} Parses an English date range.
 */
export function isWithinInterval(
    isWithinIntervalArguments: IsWithinIntervalArgumentsType,
): boolean {
    const { date, interval, timeZone } = isWithinIntervalArguments;
    if (!isUsableTimeZoneOption(timeZone)) return false;

    const checked = readIntervalOrUndefined({
        value: interval,
        timeZone,
    });
    if (checked === undefined) return false;

    const instant = readDateInput({
        value: date,
        timeZone,
    });
    if (instant === undefined) return false;

    const instantTime = instant.getTime();

    return (
        instantTime >= checked.start.getTime() &&
        instantTime < checked.end.getTime()
    );
}
