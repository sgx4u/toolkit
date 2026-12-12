import { addDurationToInstant } from "../utils/arithmetic.util.js";
import { readDateInput, resolveNow } from "../utils/date-input.util.js";
import {
    isNegativeDuration,
    negatedDuration,
    readDuration,
} from "../utils/duration.util.js";
import { rangeError } from "../utils/error.util.js";
import { resolveTimeZone } from "../utils/time-zone.util.js";
import type { IsWithinLastArgumentsType } from "./is-within-last.type.js";

/**
 * Reports whether a date is between now minus a duration and now.
 *
 * Both ends are included. Calendar units in the duration are applied in
 * the zone. A date, `now`, or duration that is not usable returns `false`.
 *
 * @throws {@link RangeError} When `duration` is negative.
 * @example
 * isWithinLast({
 *   date: "2025-12-31T12:00:00Z",
 *   duration: { days: 1 },
 *   now: "2026-01-01T00:00:00Z",
 *   timeZone: "UTC",
 * }); // true
 */
export function isWithinLast({
    date,
    duration,
    now,
    timeZone,
}: IsWithinLastArgumentsType): boolean {
    const zone = resolveTimeZone({ functionName: "isWithinLast", timeZone });
    const checked = readDuration(duration);
    if (checked === undefined) return false;
    if (isNegativeDuration(checked)) {
        throw rangeError({
            functionName: "isWithinLast",
            argumentName: "duration",
            requirement: "a zero or positive duration",
            value: duration,
        });
    }

    const instant = readDateInput({
        functionName: "isWithinLast",
        value: date,
        timeZone: zone,
    });
    if (instant === undefined) return false;

    const current =
        now === undefined
            ? resolveNow()
            : readDateInput({
                  functionName: "isWithinLast",
                  value: now,
                  timeZone: zone,
              });
    if (current === undefined) return false;

    const earlierTime = Math.trunc(
        addDurationToInstant({
            functionName: "isWithinLast",
            epochMilliseconds: current.getTime(),
            duration: negatedDuration(checked),
            timeZone: zone,
            disambiguation: "compatible",
            overflow: "constrain",
        }),
    );

    const instantTime = instant.getTime();
    const nowTime = current.getTime();
    return instantTime >= earlierTime && instantTime <= nowTime;
}
