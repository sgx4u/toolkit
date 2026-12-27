import type { DurationType } from "../types/duration.type.js";
import type { CalendarUnitType } from "../types/time.type.js";
import { MILLISECONDS_PER_FIXED_UNIT } from "../constants/time.constant.js";
import type { DateInputType } from "../types/date-input.type.js";
import {
    calendarSteps,
    differenceInInstantUnit,
    elapsedMilliseconds,
} from "../utils/arithmetic.util.js";
import { dateFromInstant, readDateInput } from "../utils/date-input.util.js";
import { measureDuration } from "../utils/duration-length.util.js";
import { readDuration } from "../utils/duration.util.js";
import { resolveTimeZone } from "../utils/time-zone.util.js";
import { isCalendarUnit } from "../utils/unit.util.js";
import type { RoundDurationArgumentsType } from "./round-duration.type.js";

/**
 * Rounds a duration to a unit.
 *
 * The whole duration is collapsed into `smallestUnit`, so the result has at
 * most one field: 1 hour 20 minutes rounded to minutes is 80 minutes. A
 * result of zero is `{}`. A negative duration keeps its sign.
 *
 * Clock units use fixed lengths. Without `relativeTo`, a day is 24 hours and
 * a week is seven of them. With `relativeTo`, days, weeks, months, quarters,
 * and years are counted on the calendar in `timeZone`, so a day that is 23
 * or 25 hours long is still one day. Rounding to months, quarters, or years
 * needs `relativeTo`. A fraction of a unit is measured against the length
 * of that unit from `relativeTo`. A duration, `relativeTo`, unit, mode, or
 * `timeZone` that is not usable is `undefined`, and so is a calendar unit
 * counted past the range of `Date`.
 *
 * @returns A new duration in whole units of `smallestUnit`, or `undefined` when the duration cannot be rounded.
 * @example
 * roundDuration({ duration: { minutes: 90 }, smallestUnit: "hour" }) // { hours: 2 }
 * roundDuration({ duration: { minutes: 20 }, smallestUnit: "hour", mode: "down" }) // {}
 * roundDuration({ duration: { minutes: 20 }, smallestUnit: "hour", mode: "up" }) // { hours: 1 }
 * roundDuration({ duration: { minutes: -90 }, smallestUnit: "hour" }) // { hours: -2 }
 * roundDuration({
 *     duration: { hours: 11.6 },
 *     smallestUnit: "day",
 *     relativeTo: "2026-03-08",
 *     timeZone: "America/New_York",
 * }) // { days: 1 }
 * @see {@link roundToUnit} Rounds a date to a unit increment.
 * @see {@link durationToMilliseconds} Measures a duration from an instant.
 * @see {@link normalizeDuration} Balances a duration into larger units.
 */
export function roundDuration(
    roundDurationArguments: RoundDurationArgumentsType,
): DurationType | undefined {
    const {
        duration,
        smallestUnit: unit,
        mode = "nearest",
        timeZone,
        relativeTo,
    } = roundDurationArguments;

    if (relativeTo !== undefined && isCalendarUnit(unit)) {
        return roundOnCalendar({ duration, unit, mode, relativeTo, timeZone });
    }
    if (unit === "month" || unit === "quarter" || unit === "year") {
        return undefined;
    }

    const length = measureDuration({ duration, relativeTo, timeZone });
    if (length === undefined) return undefined;

    const count = roundCount({
        value: length / MILLISECONDS_PER_FIXED_UNIT[unit],
        mode,
    });

    return count === 0 ? {} : { [`${unit}s`]: count };
}

/**
 * Rounds to whole days, weeks, months, quarters, or years counted on the
 * calendar from `relativeTo`, so a day of 23 or 25 hours is one day.
 *
 * @returns The duration, or `undefined` when `relativeTo` is not usable or the duration ends outside the range of `Date`.
 */
function roundOnCalendar({
    duration,
    unit,
    mode,
    relativeTo,
    timeZone: timeZoneOption,
}: {
    duration: DurationType;
    unit: CalendarUnitType;
    mode: "nearest" | "down" | "up";
    relativeTo: DateInputType;
    timeZone: string | undefined;
}): DurationType | undefined {
    const checked = readDuration(duration);
    const timeZone = resolveTimeZone({ timeZone: timeZoneOption });
    if (checked === undefined || timeZone === undefined) return undefined;

    const start = readDateInput({ value: relativeTo, timeZone });
    if (start === undefined) return undefined;

    const earlierEpoch = start.getTime();
    const elapsed = elapsedMilliseconds({
        epochMilliseconds: earlierEpoch,
        duration: checked,
        timeZone,
    });
    if (elapsed === undefined) return undefined;

    const laterEpoch = earlierEpoch + elapsed;
    if (dateFromInstant(laterEpoch) === undefined) return undefined;

    const awayFromZero = laterEpoch < earlierEpoch ? "floor" : "ceil";
    const count = differenceInInstantUnit({
        laterEpoch,
        earlierEpoch,
        unit,
        timeZone,
        rounding: (
            { nearest: "round", down: "truncate", up: awayFromZero } as const
        )[mode],
    });
    const { field, size } = calendarSteps[unit];

    return count === 0 ? {} : { [field]: count * size };
}

/** The whole count for a fractional one. Halfway goes away from zero. */
function roundCount({
    value,
    mode,
}: {
    value: number;
    mode: "nearest" | "down" | "up";
}): number {
    const round = { nearest: Math.round, down: Math.floor, up: Math.ceil }[
        mode
    ];

    return Math.sign(value) * round(Math.abs(value));
}
