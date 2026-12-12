import { addDurationToInstant } from "../utils/arithmetic.util.js";
import { readDateInput, resolveNow } from "../utils/date-input.util.js";
import { isNegativeDuration, readDuration } from "../utils/duration.util.js";
import { rangeError } from "../utils/error.util.js";
import { resolveTimeZone } from "../utils/time-zone.util.js";
import type { IsWithinNextArgumentsType } from "./is-within-next.type.js";

/**
 * Reports whether a date is between now and now plus a duration.
 *
 * Both ends are included. Calendar units in the duration are applied in
 * the zone. A date, `now`, or duration that is not usable returns `false`.
 *
 * @throws {@link RangeError} When `duration` is negative.
 * @example
 * isWithinNext({
 *   date: "2026-01-01T12:00:00Z",
 *   duration: { hours: 24 },
 *   now: "2026-01-01T00:00:00Z",
 *   timeZone: "UTC",
 * }); // true
 */
export function isWithinNext({
    date,
    duration,
    now,
    timeZone,
}: IsWithinNextArgumentsType): boolean {
    const zone = resolveTimeZone({ functionName: "isWithinNext", timeZone });
    const checked = readDuration(duration);
    if (checked === undefined) return false;
    if (isNegativeDuration(checked)) {
        throw rangeError({
            functionName: "isWithinNext",
            argumentName: "duration",
            requirement: "a zero or positive duration",
            value: duration,
        });
    }

    const instant = readDateInput({
        functionName: "isWithinNext",
        value: date,
        timeZone: zone,
    });
    if (instant === undefined) return false;

    const current =
        now === undefined
            ? resolveNow()
            : readDateInput({
                  functionName: "isWithinNext",
                  value: now,
                  timeZone: zone,
              });
    if (current === undefined) return false;

    const laterTime = Math.trunc(
        addDurationToInstant({
            functionName: "isWithinNext",
            epochMilliseconds: current.getTime(),
            duration: checked,
            timeZone: zone,
            disambiguation: "compatible",
            overflow: "constrain",
        }),
    );

    const instantTime = instant.getTime();
    const nowTime = current.getTime();
    return instantTime >= nowTime && instantTime <= laterTime;
}
