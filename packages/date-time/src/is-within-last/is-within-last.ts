import { addDurationToInstant } from "../utils/arithmetic.util.js";
import { readDateInput, readNowInput } from "../utils/date-input.util.js";
import {
    isNegativeDuration,
    negatedDuration,
    readDuration,
} from "../utils/duration.util.js";
import { resolveTimeZone } from "../utils/time-zone.util.js";
import type { IsWithinLastArgumentsType } from "./is-within-last.type.js";

/**
 * Reports whether a date is between now minus a duration and now.
 *
 * Both ends are included. Calendar units in the duration are applied in
 * the zone. A date, `now`, duration, or zone that is not usable returns
 * `false`. A negative duration also returns `false`. The inputs are not
 * mutated.
 *
 * @example
 * isWithinLast({ date: "2025-12-31T12:00:00Z", duration: { days: 1 }, now: "2026-01-01T00:00:00Z", timeZone: "UTC" }) // true
 * isWithinLast({ date: "2026-01-01T00:00:00Z", duration: { days: 1 }, now: "2026-01-01T00:00:00Z", timeZone: "UTC" }) // true
 * isWithinLast({ date: "2025-12-30T00:00:00Z", duration: { days: 1 }, now: "2026-01-01T00:00:00Z", timeZone: "UTC" }) // false
 * @see {@link isWithinNext} Reports whether a date is between now and now plus a duration.
 * @see {@link isYesterday} Reports whether a date falls on the previous calendar day.
 */
export function isWithinLast(
    isWithinLastArguments: IsWithinLastArgumentsType,
): boolean {
    const { date, duration, now, timeZone } = isWithinLastArguments;
    const zone = resolveTimeZone({ timeZone });
    if (zone === undefined) return false;

    const checked = readDuration(duration);
    if (checked === undefined || isNegativeDuration(checked)) return false;

    const instant = readDateInput({
        value: date,
        timeZone: zone,
    });
    if (instant === undefined) return false;

    const current = readNowInput({ now, timeZone: zone });
    if (current === undefined) return false;

    const earlier = addDurationToInstant({
        epochMilliseconds: current.getTime(),
        duration: negatedDuration(checked),
        timeZone: zone,
        disambiguation: "compatible",
        overflow: "constrain",
    });
    const earlierTime = Math.trunc(Number(earlier));
    const instantTime = instant.getTime();
    const nowTime = current.getTime();

    return instantTime >= earlierTime && instantTime <= nowTime;
}
