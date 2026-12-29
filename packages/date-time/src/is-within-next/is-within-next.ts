import { addDurationToInstant } from "../utils/arithmetic.util.js";
import { readDateInput, readNowInput } from "../utils/date-input.util.js";
import { isNegativeDuration, readDuration } from "../utils/duration.util.js";
import { resolveTimeZone } from "../utils/time-zone.util.js";
import type { IsWithinNextArgumentsType } from "./is-within-next.type.js";

/**
 * Reports whether a date is between now and now plus a duration.
 *
 * Both ends are included. Calendar units in the duration are applied in
 * the zone. A date, `now`, duration, or zone that is not usable returns
 * `false`. A negative duration also returns `false`. The inputs are not
 * mutated.
 *
 * @example
 * isWithinNext({ date: "2026-01-01T12:00:00Z", duration: { hours: 24 }, now: "2026-01-01T00:00:00Z", timeZone: "UTC" }) // true
 * isWithinNext({ date: "2026-01-02T00:00:00Z", duration: { hours: 24 }, now: "2026-01-01T00:00:00Z", timeZone: "UTC" }) // true
 * isWithinNext({ date: "2026-01-02T00:00:00.001Z", duration: { hours: 24 }, now: "2026-01-01T00:00:00Z", timeZone: "UTC" }) // false
 * @see {@link isWithinLast} Reports whether a date is between now minus a duration and now.
 * @see {@link isTomorrow} Reports whether a date falls on the next calendar day.
 */
export function isWithinNext(
    isWithinNextArguments: IsWithinNextArgumentsType,
): boolean {
    const { date, duration, now, timeZone } = isWithinNextArguments;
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

    const later = addDurationToInstant({
        epochMilliseconds: current.getTime(),
        duration: checked,
        timeZone: zone,
        disambiguation: "compatible",
        overflow: "constrain",
    });
    const laterTime = Math.trunc(Number(later));
    const instantTime = instant.getTime();
    const nowTime = current.getTime();

    return instantTime >= nowTime && instantTime <= laterTime;
}
