import type { DurationType } from "../types/duration.type.js";
import type { ClockUnitType, TimeUnitType } from "../types/time.type.js";
import { MILLISECONDS_PER_DAY } from "../constants/time.constant.js";
import { durationToMilliseconds } from "../duration-to-milliseconds/duration-to-milliseconds.js";
import { millisecondsToDuration } from "../milliseconds-to-duration/milliseconds-to-duration.js";
import { readDuration } from "../utils/duration.util.js";
import { rangeError } from "../utils/error.util.js";
import { resolveTimeZone } from "../utils/time-zone.util.js";
import { assertTimeUnit } from "../utils/unit.util.js";
import type { RoundDurationArgumentsType } from "./round-duration.type.js";

const clockUnitMilliseconds: Readonly<Record<string, number>> = {
    hour: 3_600_000,
    minute: 60_000,
    second: 1_000,
    millisecond: 1,
};

const unitMilliseconds: Readonly<Record<string, number>> = {
    week: 7 * MILLISECONDS_PER_DAY,
    day: MILLISECONDS_PER_DAY,
    ...clockUnitMilliseconds,
};

/**
 * Rounds a duration to a unit.
 *
 * Clock units use fixed lengths. Without `relativeTo`, a day is 24 hours and
 * a week is seven of them. With `relativeTo`, days, weeks, months, quarters,
 * and years are counted on the calendar in `timeZone`, so a day that is 23
 * or 25 hours long is still one day. Rounding to months, quarters, or years
 * needs `relativeTo`. A fraction of a unit is measured against the length
 * of that unit from `relativeTo`.
 *
 * @returns A new duration in whole units of `smallestUnit`, or `undefined` when `duration` is not usable.
 * @throws {@link RangeError} When a calendar unit has no `relativeTo`, `mode` is unknown, or `smallestUnit` is unknown.
 * @example
 * roundDuration({ duration: { minutes: 90 }, smallestUnit: "hour" }); // { hours: 2 }
 */
export function roundDuration({
    duration,
    smallestUnit: smallestUnitInput,
    mode = "nearest",
    timeZone,
    relativeTo,
}: RoundDurationArgumentsType): DurationType | undefined {
    const unit = assertTimeUnit({
        functionName: "roundDuration",
        value: smallestUnitInput,
        argumentName: "smallestUnit",
    });
    if (mode !== "nearest" && mode !== "down" && mode !== "up") {
        throw rangeError({
            functionName: "roundDuration",
            argumentName: "mode",
            requirement: `"nearest", "down", or "up"`,
            value: mode,
        });
    }

    const zone = resolveTimeZone({ functionName: "roundDuration", timeZone });
    if (unitMilliseconds[unit] === undefined && relativeTo === undefined) {
        throw rangeError({
            functionName: "roundDuration",
            argumentName: "smallestUnit",
            requirement:
                "a clock unit, or pass `relativeTo` for a calendar unit",
            value: unit,
        });
    }

    const checked = readDuration(duration);
    if (checked === undefined) return undefined;

    const length = durationToMilliseconds({
        duration: checked,
        timeZone: zone,
        ...(relativeTo !== undefined ? { relativeTo } : {}),
    });
    if (length === undefined) return undefined;

    if (relativeTo !== undefined && !(unit in clockUnitMilliseconds)) {
        return roundOnCalendar({
            length,
            unit,
            mode,
            durationArguments: { relativeTo, timeZone: zone },
        });
    }

    const size = unitMilliseconds[unit] as number;
    const rounded = roundToSize({ value: length, size, mode });
    const count = rounded / size;
    if (count === 0) return {};

    return millisecondsToDuration({
        milliseconds: rounded,
        largestUnit: unit as "week" | "day" | ClockUnitType,
        smallestUnit:
            unit === "week" || unit === "day"
                ? "millisecond"
                : (unit as ClockUnitType),
    }) as DurationType;
}

/**
 * Rounds to whole days, weeks, months, quarters, or years counted on the
 * calendar from `relativeTo`, so a day of 23 or 25 hours is one day.
 *
 * @param length - The signed length from `relativeTo`, in milliseconds.
 */
function roundOnCalendar({
    length,
    unit,
    mode,
    durationArguments,
}: {
    length: number;
    unit: TimeUnitType;
    mode: "nearest" | "down" | "up";
    durationArguments: Pick<
        RoundDurationArgumentsType,
        "relativeTo" | "timeZone"
    >;
}): DurationType {
    const sign = length < 0 ? -1 : 1;
    const field =
        unit === "year"
            ? "years"
            : unit === "week"
              ? "weeks"
              : unit === "day"
                ? "days"
                : "months";
    const perUnit = unit === "quarter" ? 3 : 1;
    const elapsed = (count: number): number =>
        Math.abs(
            durationToMilliseconds({
                duration: { [field]: sign * count * perUnit },
                ...durationArguments,
            }) as number,
        );
    const magnitude = Math.abs(length);
    let whole = Math.floor(magnitude / elapsed(1));
    while (whole > 0 && elapsed(whole) > magnitude) whole -= 1;
    while (elapsed(whole + 1) <= magnitude) whole += 1;

    const fraction =
        (magnitude - elapsed(whole)) / (elapsed(whole + 1) - elapsed(whole));
    const count =
        mode === "down" || fraction === 0
            ? whole
            : mode === "up"
              ? whole + 1
              : whole + Math.round(fraction);

    return count === 0 ? {} : { [field]: sign * count * perUnit };
}

/**
 * @param value - The signed length.
 * @param size - The positive unit length.
 * @param mode - How a fraction is resolved.
 * @returns The rounded length.
 */
function roundToSize({
    value,
    size,
    mode,
}: {
    value: number;
    size: number;
    mode: "nearest" | "down" | "up";
}): number {
    const sign = value < 0 ? -1 : 1;
    const quotient = Math.abs(value) / size;
    const whole =
        mode === "down"
            ? Math.floor(quotient)
            : mode === "up"
              ? Math.ceil(quotient)
              : Math.round(quotient);

    return sign * whole * size;
}
