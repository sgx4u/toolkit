import { readDateInput } from "../utils/date-input.util.js";
import { createOpeningHours } from "../utils/opening-hours.util.js";
import { resolveTimeZone } from "../utils/time-zone.util.js";
import type { GetNextOpeningTimeArgumentsType } from "./get-next-opening-time.type.js";

/**
 * Returns the next time a weekly schedule opens.
 *
 * An instant that is already inside open hours is not returned. The search
 * stops after 400 days.
 *
 * @returns A new `Date`, or `undefined` when `date` is not a real date or the schedule does not open.
 * @throws {@link TypeError} When `schedule` is not a weekly schedule.
 * @throws {@link RangeError} When a range or closure in `schedule` is not valid, or `timeZone` is not usable.
 * @example
 * getNextOpeningTime({
 *   date: "2026-11-26T08:00:00Z",
 *   schedule: { hours: { 4: [{ start: "09:00", end: "17:00" }] } },
 *   timeZone: "UTC",
 * })?.toISOString(); // "2026-11-26T09:00:00.000Z"
 */
export function getNextOpeningTime({
    date,
    schedule,
    timeZone,
}: GetNextOpeningTimeArgumentsType): Date | undefined {
    const zone = resolveTimeZone({
        functionName: "getNextOpeningTime",
        timeZone,
    });
    const hours = createOpeningHours({
        functionName: "getNextOpeningTime",
        schedule,
        timeZone: zone,
    });
    const instant = readDateInput({
        functionName: "getNextOpeningTime",
        value: date,
        timeZone: zone,
    });
    if (instant === undefined) return undefined;

    const opening = hours.nextOpening({
        epochMilliseconds: instant.getTime(),
    });

    return opening === undefined ? undefined : new Date(opening);
}
