import type { CronScheduleType } from "../types/cron.type.js";
import { isArgumentsObject } from "../utils/arguments.util.js";
import { earlierCronRuns, readCronSchedule } from "../utils/cron.util.js";
import { readDateInput, readNowInput } from "../utils/date-input.util.js";
import { readIntegerInRange } from "../utils/integer.util.js";
import { resolveTimeZone } from "../utils/time-zone.util.js";
import type { GetPreviousCronRunsArgumentsType } from "./get-previous-cron-runs.type.js";

/**
 * Returns earlier times a cron schedule fired, newest first.
 *
 * The call takes the schedule itself or one arguments object. The newest
 * run is first. A run at `now` is not included, and `startDate` is
 * exclusive: a run at that instant is not returned. A wall time skipped by
 * daylight saving does not run, and a repeated wall time runs once, at the
 * earlier instant, as in `getNextCronRuns`. The search stops at `startDate`
 * and 400 years before `now`, the same span `getNextCronRuns` looks ahead.
 * The runs found before the search stops are returned, so the list can be
 * shorter than `count`: a yearly schedule gives at most 400 runs.
 * `31W` in a month with 30 days skips that month. A run before the start of
 * the `Date` range is not returned. `count` is an integer from 1 through
 * 1000; a value outside that range gives `undefined`. A valid schedule with
 * no run gives `[]`. An expression that does not parse, including
 * `@reboot`, an object that is not a parsed schedule, and a `now` or
 * `startDate` that is not a date give `undefined`. An unusable `timeZone`
 * gives `undefined`. Nothing throws, no input is mutated, and the returned
 * dates are new.
 *
 * @returns The runs, newest first, `[]` when a valid schedule has no run,
 * or `undefined` when the schedule, `count`, `now`, `startDate`, or
 * `timeZone` cannot be used.
 * @decision A search that ends before `count` runs are found returns the runs it found, not `undefined`, because a shorter list is still the correct answer for a rare schedule.
 * @example
 * getPreviousCronRuns({
 *   schedule: "0 9 * * *",
 *   now: "2026-11-26T10:00:00Z",
 *   timeZone: "UTC",
 * })?.[0]?.toISOString() // "2026-11-26T09:00:00.000Z"
 * getPreviousCronRuns({
 *   schedule: "0 9 * * *",
 *   now: "2026-11-26T10:00:00Z",
 *   timeZone: "UTC",
 *   count: 2,
 * })?.map((date) => date.toISOString()) // ["2026-11-26T09:00:00.000Z", "2026-11-25T09:00:00.000Z"]
 * getPreviousCronRuns({
 *   schedule: "@reboot",
 *   now: "2026-11-26T10:00:00Z",
 *   timeZone: "UTC",
 * }) // undefined
 * @see {@link getNextCronRuns} Lists the next times a schedule fires.
 * @see {@link isValidCronExpression} Reports whether text is a cron expression.
 * @see {@link parseCronExpression} Returns a `CronScheduleType`.
 */
export function getPreviousCronRuns(
    input: string | CronScheduleType | GetPreviousCronRunsArgumentsType,
): Date[] | undefined {
    const {
        schedule,
        count: requestedCount = 1,
        now,
        startDate,
        timeZone,
    }: GetPreviousCronRunsArgumentsType = isArgumentsObject(input) &&
    "schedule" in input
        ? input
        : { schedule: input };
    const count = readIntegerInRange({
        value: requestedCount,
        minimum: 1,
        maximum: 1_000,
    });
    if (count === undefined) return undefined;

    const zone = resolveTimeZone({ timeZone });
    if (zone === undefined) return undefined;

    const parsed = readCronSchedule({ schedule });
    if (parsed === undefined) return undefined;

    const before = readNowInput({ now, timeZone: zone })?.getTime();
    if (before === undefined) return undefined;

    const earliest =
        startDate === undefined
            ? undefined
            : readDateInput({ value: startDate, timeZone: zone })?.getTime();
    if (startDate !== undefined && earliest === undefined) return undefined;

    return earlierCronRuns({
        schedule: parsed,
        before,
        after: earliest,
        count,
        timeZone: zone,
    });
}
