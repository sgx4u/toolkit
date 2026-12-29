import { TIME_UNITS } from "../constants/time.constant.js";
import type { DateInputType } from "../types/date-input.type.js";
import type { DurationType } from "../types/duration.type.js";
import type { TimeUnitType } from "../types/time.type.js";
import {
    durationBetweenInstants,
    elapsedMilliseconds,
} from "../utils/arithmetic.util.js";
import { isArgumentsObject } from "../utils/arguments.util.js";
import { dateFromInstant, readDateInput } from "../utils/date-input.util.js";
import { durationFieldNames, readDuration } from "../utils/duration.util.js";
import type { DurationFieldNameType } from "../utils/duration.util.js";
import {
    isUsableTimeZoneOption,
    resolveTimeZone,
} from "../utils/time-zone.util.js";
import type { NormalizeDurationArgumentsType } from "./normalize-duration.type.js";

/** What each field carries into, smallest first. */
const carries = [
    { from: "milliseconds", into: "seconds", unit: "second", size: 1_000 },
    { from: "seconds", into: "minutes", unit: "minute", size: 60 },
    { from: "minutes", into: "hours", unit: "hour", size: 60 },
    { from: "hours", into: "days", unit: "day", size: 24 },
] as const;

/**
 * Balances a duration so smaller units do not overflow.
 *
 * The call takes the duration itself or one arguments object. An object that
 * has a `duration` field is the arguments object. Without `relativeTo`, a
 * day is 24 hours and the function does not convert to or from months or
 * years. `90` minutes becomes `1` hour and `30` minutes. Months and years
 * stay as they are, and so do weeks: a `weeks` field is not turned into
 * days, and days carry into weeks only when `largestUnit` is `"week"`. A
 * negative duration keeps its sign. With `relativeTo`, the duration is added
 * to that instant and read back on the calendar in the zone in units up to
 * `largestUnit`, which is then `"year"` when it is omitted. A duration,
 * `relativeTo`, `largestUnit`, or `timeZone` that is not usable is
 * `undefined`.
 *
 * @returns A new duration without zero fields, or `undefined` when the duration cannot be balanced.
 * @decision With `relativeTo`, `largestUnit` is `"year"` by default and not `"day"`, because a caller who gives a start date wants months and years, and two months would become 59 days.
 * @example
 * normalizeDuration({ minutes: 90 }) // { hours: 1, minutes: 30 }
 * normalizeDuration({ duration: { hours: 26 } }) // { days: 1, hours: 2 }
 * @example
 * normalizeDuration({
 *     duration: { months: 14, days: 45 },
 *     relativeTo: "2026-01-01",
 *     timeZone: "UTC",
 * }) // { years: 1, months: 3, days: 14 }
 * @see {@link addDurations} Adds two durations field by field.
 * @see {@link formatDurationCompact} Writes compact unit symbols.
 * @see {@link durationToMilliseconds} Returns the exact length of a duration in milliseconds.
 * @see {@link roundDuration} Rounds a duration to a unit.
 */
export function normalizeDuration(
    input: DurationType | NormalizeDurationArgumentsType,
): DurationType | undefined {
    const {
        duration,
        relativeTo,
        largestUnit = relativeTo === undefined ? "day" : "year",
        timeZone,
    }: NormalizeDurationArgumentsType = isArgumentsObject(input) &&
    "duration" in input
        ? input
        : { duration: input };

    const checked = readDuration(duration);
    if (checked === undefined || !isUsableTimeZoneOption(timeZone)) {
        return undefined;
    }

    if (relativeTo !== undefined) {
        return balanceOnCalendar({
            duration: checked,
            largestUnit,
            relativeTo,
            timeZone,
        });
    }

    const balanced = Object.fromEntries(
        durationFieldNames.map((fieldName) => [
            fieldName,
            checked[fieldName] ?? 0,
        ]),
    ) as Record<DurationFieldNameType, number>;

    // Days carry into weeks only when weeks are asked for.
    const steps =
        largestUnit === "week"
            ? [
                  ...carries,
                  {
                      from: "days",
                      into: "weeks",
                      unit: "week",
                      size: 7,
                  } as const,
              ]
            : carries;
    for (const { from, into, unit, size } of steps) {
        if (TIME_UNITS.indexOf(unit) < TIME_UNITS.indexOf(largestUnit)) break;

        const value = balanced[from];
        const whole = Math.trunc(value / size);
        if (whole === 0) continue;

        const rest = withoutNoise(value - whole * size);
        balanced[from] = Math.abs(rest) < size ? rest : value - whole * size;
        balanced[into] += whole;
    }

    const result: DurationType = {};
    for (const fieldName of durationFieldNames) {
        const value = balanced[fieldName];
        if (value !== 0) {
            result[fieldName] = value;
        }
    }

    return result;
}

/**
 * Adds the duration to `relativeTo` and reads it back in calendar units.
 *
 * @returns The duration, or `undefined` when `relativeTo` or the zone is not usable or the end is outside the range of `Date`.
 */
function balanceOnCalendar({
    duration,
    largestUnit,
    relativeTo,
    timeZone: timeZoneOption,
}: {
    duration: DurationType;
    largestUnit: TimeUnitType;
    relativeTo: DateInputType;
    timeZone: string | undefined;
}): DurationType | undefined {
    const timeZone = resolveTimeZone({ timeZone: timeZoneOption });
    if (timeZone === undefined) return undefined;

    const start = readDateInput({ value: relativeTo, timeZone });
    if (start === undefined) return undefined;

    const earlierEpoch = start.getTime();
    const elapsed = elapsedMilliseconds({
        epochMilliseconds: earlierEpoch,
        duration,
        timeZone,
    });
    if (elapsed === undefined) return undefined;

    const wholeElapsed = Math.trunc(elapsed);
    const laterEpoch = earlierEpoch + wholeElapsed;
    if (dateFromInstant(laterEpoch) === undefined) return undefined;

    const balanced = durationBetweenInstants({
        laterEpoch,
        earlierEpoch,
        timeZone,
        largestUnit,
        smallestUnit: "millisecond",
    });
    const fraction = withoutNoise(elapsed - wholeElapsed);
    if (balanced === undefined || fraction === 0) return balanced;

    return {
        ...balanced,
        milliseconds: (balanced.milliseconds ?? 0) + fraction,
    };
}

/** Drops the binary noise of a fraction: `25.1 - 24` is `1.1000000000000014`. */
function withoutNoise(value: number): number {
    return Math.round(value * 1e9) / 1e9;
}
