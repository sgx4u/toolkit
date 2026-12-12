import { assertIntegerInRange } from "../utils/assert.util.js";
import { readDateInput, resolveNow } from "../utils/date-input.util.js";
import { earlierCronRuns, readCronSchedule } from "../utils/cron.util.js";
import { resolveTimeZone } from "../utils/time-zone.util.js";
import type { GetPreviousCronRunsArgumentsType } from "./get-previous-cron-runs.type.js";

/**
 * Returns earlier times a cron schedule fired, newest first.
 *
 * A run at `now` or at `startDate` is not included. A wall time skipped by
 * daylight saving does not run, and a repeated wall time runs once, at the
 * earlier instant. The search stops at `startDate` and 400 years before `now`.
 *
 * @returns The runs. Returns `[]` when a valid schedule has no run, and `undefined` when the expression or object is not a schedule, or `now` or `startDate` is not usable.
 * @throws {@link RangeError} When `count` is not an integer from 1 through 1000, or `timeZone` is not usable.
 * @throws {@link TypeError} When `schedule` is neither a string nor an object.
 * @example
 * getPreviousCronRuns({
 *   schedule: "0 9 * * *",
 *   now: "2026-11-26T10:00:00Z",
 *   timeZone: "UTC",
 * })[0]?.toISOString(); // "2026-11-26T09:00:00.000Z"
 */
export function getPreviousCronRuns({
    schedule,
    count: requestedCount,
    now,
    startDate,
    timeZone,
}: GetPreviousCronRunsArgumentsType): Date[] | undefined {
    const count = assertIntegerInRange({
        functionName: "getPreviousCronRuns",
        value: requestedCount === undefined ? 1 : requestedCount,
        argumentName: "count",
        minimum: 1,
        maximum: 1_000,
    });
    const zone = resolveTimeZone({
        functionName: "getPreviousCronRuns",
        timeZone,
    });
    const parsed = readCronSchedule({
        schedule,
        functionName: "getPreviousCronRuns",
    });
    if (parsed === undefined) return undefined;

    const before =
        now === undefined
            ? resolveNow().getTime()
            : readDateInput({
                  functionName: "getPreviousCronRuns",
                  value: now,
                  timeZone: zone,
              })?.getTime();
    if (before === undefined) return undefined;

    const earliest =
        startDate === undefined
            ? undefined
            : readDateInput({
                  functionName: "getPreviousCronRuns",
                  value: startDate,
                  timeZone: zone,
              })?.getTime();
    if (startDate !== undefined && earliest === undefined) return undefined;

    return earlierCronRuns({
        functionName: "getPreviousCronRuns",
        schedule: parsed,
        before,
        after: earliest,
        count,
        timeZone: zone,
    });
}
