import { cronMatches, readCronSchedule } from "../utils/cron.util.js";
import { readDateInput } from "../utils/date-input.util.js";
import { resolveTimeZone } from "../utils/time-zone.util.js";
import type { DoesCronMatchArgumentsType } from "./does-cron-match.type.js";

/**
 * Reports whether a schedule fires at a date.
 *
 * The date must fall on a whole second. When both the day of the month and
 * the day of the week are restricted, either field matching is enough,
 * unless one of them starts with `*`, as a step over `*` does: then both
 * must match. A
 * wall time that a zone repeats matches at its earlier instant only, as in
 * `getNextCronRuns`. A wall time skipped by daylight saving does not match.
 * On the New York fall-back, `2024-11-03T05:30:00Z` matches `30 1 * * *`
 * and the repeat at `2024-11-03T06:30:00Z` does not. The skipped 02:30 on
 * `2024-03-10` does not match `30 2 * * *`. An expression that does not
 * parse, an object that is not a parsed schedule, a date that is not
 * usable, a date with a fractional second, or an unusable `timeZone` gives
 * `false`. Nothing throws and no input is mutated.
 *
 * @example
 * doesCronMatch({
 *   schedule: "0 9 * * *",
 *   date: "2026-11-26T09:00:00Z",
 *   timeZone: "UTC",
 * }) // true
 * doesCronMatch({
 *   schedule: "0 9 * * *",
 *   date: "2026-11-26T09:01:00Z",
 *   timeZone: "UTC",
 * }) // false
 * doesCronMatch({
 *   schedule: "0 0 29 2 *",
 *   date: "2024-02-29T00:00:00Z",
 *   timeZone: "UTC",
 * }) // true
 * doesCronMatch({
 *   schedule: "30 1 * * *",
 *   date: "2024-11-03T05:30:00Z",
 *   timeZone: "America/New_York",
 * }) // true
 * doesCronMatch({
 *   schedule: "30 1 * * *",
 *   date: "2024-11-03T06:30:00Z",
 *   timeZone: "America/New_York",
 * }) // false
 * @see {@link describeCronExpression} Writes the schedule in English.
 * @see {@link parseCronExpression} Returns a `CronScheduleType`.
 * @see {@link getNextCronRuns} Lists the next times a schedule fires.
 */
export function doesCronMatch(
    doesCronMatchArguments: DoesCronMatchArgumentsType,
): boolean {
    const { schedule, date, timeZone } = doesCronMatchArguments;
    const zone = resolveTimeZone({ timeZone });
    if (zone === undefined) return false;

    const parsed = readCronSchedule({ schedule });
    if (parsed === undefined) return false;

    const instant = readDateInput({ value: date, timeZone: zone });
    if (instant === undefined) return false;

    return cronMatches({
        schedule: parsed,
        epochMilliseconds: instant.getTime(),
        timeZone: zone,
    });
}
