import type { CronScheduleType } from "../types/cron.type.js";
import { isArgumentsObject } from "../utils/arguments.util.js";
import { readCronSchedule, upcomingCronRuns } from "../utils/cron.util.js";
import { readDateInput, readNowInput } from "../utils/date-input.util.js";
import { readIntegerInRange } from "../utils/integer.util.js";
import { resolveTimeZone } from "../utils/time-zone.util.js";
import type { GetNextCronRunsArgumentsType } from "./get-next-cron-runs.type.js";

/**
 * Returns the next times a cron schedule fires.
 *
 * The call takes the schedule itself or one arguments object. Runs are
 * oldest first. A wall time skipped by daylight saving does not run. A
 * repeated wall time runs once, at the earlier instant. A run at `now` is
 * included. A `now` that has a fractional second is past the run of that
 * second, so `09:00:00.344` does not return the 09:00:00 run. The search
 * stops at `endDate`, which is exclusive, and after 400 years, a whole
 * cycle of the Gregorian calendar, so `0 0 29 2 *` is found even when the
 * next leap day is eight years away across a century year. The runs found
 * before the search stops are returned, so the list can be shorter than
 * `count`: a yearly schedule gives at most 401 runs. A schedule that
 * never matches, such as `0 0 30 2 *`, is ruled out without walking those
 * years. `31W` in a month with 30 days skips that month, as `31` does. A
 * run past the end of the `Date` range is not returned. `count` is an
 * integer from 1 through 1000; a value outside that range gives
 * `undefined`. A valid schedule with no run gives `[]`. An expression that
 * does not parse, including `@reboot`, an object that is not a parsed
 * schedule, and a `now` or `endDate` that is not a date give `undefined`.
 * An unusable `timeZone` gives `undefined`. Nothing throws, no input is
 * mutated, and the returned dates are new.
 *
 * @returns The runs, oldest first, `[]` when a valid schedule has no run,
 * or `undefined` when the schedule, `count`, `now`, `endDate`, or
 * `timeZone` cannot be used.
 * @decision A search that ends before `count` runs are found returns the runs it found, not `undefined`, because a shorter list is still the correct answer for a rare schedule.
 * @example
 * getNextCronRuns({
 *   schedule: "0 9 * * *",
 *   now: "2026-11-26T08:00:00Z",
 *   timeZone: "UTC",
 * })?.[0]?.toISOString() // "2026-11-26T09:00:00.000Z"
 * getNextCronRuns({
 *   schedule: "0 9 * * 1-5",
 *   now: "2026-11-26T08:00:00Z",
 *   timeZone: "UTC",
 *   count: 2,
 * })?.map((date) => date.toISOString()) // ["2026-11-26T09:00:00.000Z", "2026-11-27T09:00:00.000Z"]
 * getNextCronRuns({
 *   schedule: "@reboot",
 *   now: "2026-11-26T08:00:00Z",
 *   timeZone: "UTC",
 * }) // undefined
 * getNextCronRuns({
 *   schedule: "0 9 * * *",
 *   now: "2026-11-26T08:00:00Z",
 *   timeZone: "UTC",
 *   endDate: "2026-11-26T09:00:00Z",
 * }) // []
 * @see {@link getPreviousCronRuns} Lists earlier times a schedule fired.
 * @see {@link isValidCronExpression} Reports whether text is a cron expression.
 * @see {@link parseCronExpression} Returns a `CronScheduleType`.
 * @see {@link describeCronExpression} Describes a cron expression in English.
 * @see {@link doesCronMatch} Reports whether a schedule fires at a date.
 */
export function getNextCronRuns(
    input: string | CronScheduleType | GetNextCronRunsArgumentsType,
): Date[] | undefined {
    const {
        schedule,
        count: requestedCount = 1,
        now,
        endDate,
        timeZone,
    }: GetNextCronRunsArgumentsType = isArgumentsObject(input) &&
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

    const start = readNowInput({ now, timeZone: zone })?.getTime();
    if (start === undefined) return undefined;

    const end =
        endDate === undefined
            ? undefined
            : readDateInput({ value: endDate, timeZone: zone })?.getTime();
    if (endDate !== undefined && end === undefined) return undefined;

    return upcomingCronRuns({
        schedule: parsed,
        start,
        count,
        end,
        timeZone: zone,
    });
}
