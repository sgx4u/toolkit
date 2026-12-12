import { readDateInput } from "../utils/date-input.util.js";
import { createOpeningHours } from "../utils/opening-hours.util.js";
import { resolveTimeZone } from "../utils/time-zone.util.js";
import type { IsOpenAtArgumentsType } from "./is-open-at.type.js";

/**
 * Reports whether a weekly schedule is open at a date.
 *
 * A range whose end is not after its start continues past midnight. A
 * closure removes that calendar day and the overnight range that starts
 * on it. A value that is not a real date returns `false`.
 *
 * @throws {@link TypeError} When `schedule` is not a weekly schedule.
 * @throws {@link RangeError} When a range or closure in `schedule` is not valid, or `timeZone` is not usable.
 * @example
 * isOpenAt({
 *   date: "2026-11-26T12:00:00Z",
 *   schedule: { hours: { 4: [{ start: "09:00", end: "17:00" }] } },
 *   timeZone: "UTC",
 * }); // true
 */
export function isOpenAt({
    date,
    schedule,
    timeZone,
}: IsOpenAtArgumentsType): boolean {
    const zone = resolveTimeZone({ functionName: "isOpenAt", timeZone });
    const hours = createOpeningHours({
        functionName: "isOpenAt",
        schedule,
        timeZone: zone,
    });
    const instant = readDateInput({
        functionName: "isOpenAt",
        value: date,
        timeZone: zone,
    });
    if (instant === undefined) return false;

    return hours.isOpen({ epochMilliseconds: instant.getTime() });
}
