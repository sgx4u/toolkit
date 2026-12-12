import type { DurationType } from "../types/duration.type.js";
import type { TimeUnitType } from "../types/time.type.js";
import {
    addDurationToInstant,
    durationBetweenInstants,
} from "../utils/arithmetic.util.js";
import { readDateInput } from "../utils/date-input.util.js";
import {
    durationFieldNames,
    readDuration,
    type DurationFieldNameType,
} from "../utils/duration.util.js";
import { rangeError } from "../utils/error.util.js";
import { resolveTimeZone } from "../utils/time-zone.util.js";
import { isTimeUnit } from "../utils/unit.util.js";
import type { NormalizeDurationArgumentsType } from "./normalize-duration.type.js";

const carryInto: Readonly<
    Record<
        "milliseconds" | "seconds" | "minutes" | "hours" | "days",
        { unit: DurationFieldNameType; size: number; targetRank: number }
    >
> = {
    milliseconds: { unit: "seconds", size: 1_000, targetRank: 7 },
    seconds: { unit: "minutes", size: 60, targetRank: 6 },
    minutes: { unit: "hours", size: 60, targetRank: 5 },
    hours: { unit: "days", size: 24, targetRank: 4 },
    days: { unit: "weeks", size: 7, targetRank: 3 },
};

const rank: Readonly<Record<TimeUnitType, number>> = {
    year: 0,
    quarter: 1,
    month: 2,
    week: 3,
    day: 4,
    hour: 5,
    minute: 6,
    second: 7,
    millisecond: 8,
};

/**
 * Balances a duration so smaller units do not overflow.
 *
 * Without `relativeTo`, a day is 24 hours and the function does not convert
 * to or from months or years. `90` minutes becomes `1` hour and `30` minutes.
 * With `relativeTo`, the duration is added to that instant and read back, so
 * months and years balance on the calendar in the zone.
 *
 * @returns A new duration. Zero fields are omitted, or `undefined` when `duration` or `relativeTo` is not usable.
 * @throws {@link RangeError} When `largestUnit` is unknown or `timeZone` is invalid.
 * @example
 * normalizeDuration({ duration: { minutes: 90 } }); // { hours: 1, minutes: 30 }
 */
export function normalizeDuration({
    duration,
    largestUnit: largestUnitInput = "day",
    relativeTo,
    timeZone,
}: NormalizeDurationArgumentsType): DurationType | undefined {
    if (!isTimeUnit(largestUnitInput)) {
        throw rangeError({
            functionName: "normalizeDuration",
            argumentName: "largestUnit",
            requirement: "a time unit",
            value: largestUnitInput,
        });
    }

    const zone = resolveTimeZone({
        functionName: "normalizeDuration",
        timeZone,
    });
    const checked = readDuration(duration);
    if (checked === undefined) return undefined;

    if (relativeTo !== undefined) {
        const start = readDateInput({
            functionName: "normalizeDuration",
            value: relativeTo,
            timeZone: zone,
        });
        if (start === undefined) return undefined;

        const end = addDurationToInstant({
            functionName: "normalizeDuration",
            epochMilliseconds: start.getTime(),
            duration: checked,
            timeZone: zone,
            disambiguation: "compatible",
            overflow: "constrain",
        });
        return durationBetweenInstants({
            functionName: "normalizeDuration",
            laterEpoch: end,
            earlierEpoch: start.getTime(),
            timeZone: zone,
            largestUnit: largestUnitInput,
            smallestUnit: "millisecond",
        });
    }

    const balanced = Object.fromEntries(
        durationFieldNames.map((fieldName) => [
            fieldName,
            checked[fieldName] ?? 0,
        ]),
    ) as Record<DurationFieldNameType, number>;

    const largestRank = rank[largestUnitInput];
    const steps = [
        "milliseconds",
        "seconds",
        "minutes",
        "hours",
        "days",
    ] as const;
    for (const fieldName of steps) {
        const carry = carryInto[fieldName];
        if (
            carry.targetRank < largestRank ||
            (fieldName === "days" && largestUnitInput !== "week")
        ) {
            continue;
        }

        const value = balanced[fieldName];
        const whole = Math.trunc(value / carry.size);
        balanced[fieldName] = value - whole * carry.size;
        balanced[carry.unit] += whole;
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
