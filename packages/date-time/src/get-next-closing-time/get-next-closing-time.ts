import { readDateInput } from "../utils/date-input.util.js";
import { createOpeningHours } from "../utils/opening-hours.util.js";
import { resolveTimeZone } from "../utils/time-zone.util.js";
import type { GetNextClosingTimeArgumentsType } from "./get-next-closing-time.type.js";

/**
 * Returns the next time a weekly schedule closes.
 *
 * When the instant is open, the result is the end of the current open
 * interval. The search stops after 400 days.
 *
 * @returns A new `Date`, or `undefined` when `date` is not a real date or the schedule does not close.
 * @throws {@link TypeError} When `schedule` is not a weekly schedule.
 * @throws {@link RangeError} When a range or closure in `schedule` is not valid, or `timeZone` is not usable.
 * @example
 * getNextClosingTime({
 *   date: "2026-11-26T12:00:00Z",
 *   schedule: { hours: { 4: [{ start: "09:00", end: "17:00" }] } },
 *   timeZone: "UTC",
 * })?.toISOString(); // "2026-11-26T17:00:00.000Z"
 */
export function getNextClosingTime({
    date,
    schedule,
    timeZone,
}: GetNextClosingTimeArgumentsType): Date | undefined {
    const zone = resolveTimeZone({
        functionName: "getNextClosingTime",
        timeZone,
    });
    const hours = createOpeningHours({
        functionName: "getNextClosingTime",
        schedule,
        timeZone: zone,
    });
    const instant = readDateInput({
        functionName: "getNextClosingTime",
        value: date,
        timeZone: zone,
    });
    if (instant === undefined) return undefined;

    const closing = hours.nextClosing({
        epochMilliseconds: instant.getTime(),
    });

    return closing === undefined ? undefined : new Date(closing);
}
