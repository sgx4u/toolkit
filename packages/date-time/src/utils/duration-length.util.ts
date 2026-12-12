import { MILLISECONDS_PER_DAY } from "../constants/time.constant.js";
import type { DateInputType } from "../types/date-input.type.js";
import type { DurationType } from "../types/duration.type.js";
import { elapsedMilliseconds } from "./arithmetic.util.js";
import { readDateInput } from "./date-input.util.js";
import { clockMilliseconds } from "./duration.util.js";
import { rangeError } from "./error.util.js";

/**
 * The length of a duration in milliseconds.
 *
 * Without `relativeTo`, a day is 24 hours and a week is 7 days.
 *
 * @param duration - A valid duration.
 * @param timeZone - The zone of `relativeTo`, already checked.
 * @param argumentName - The argument that holds the duration, for the error.
 * @returns The signed length, or `undefined` when `relativeTo` is not usable or the length is too large for a number.
 * @throws {@link RangeError} When months or years are present without `relativeTo`.
 */
export function measureDuration({
    duration,
    relativeTo,
    timeZone,
    functionName,
    argumentName = "duration",
}: {
    duration: DurationType;
    relativeTo: DateInputType | undefined;
    timeZone: string;
    functionName: string;
    argumentName?: string;
}): number | undefined {
    let length: number;
    if (relativeTo === undefined) {
        if (duration.years || duration.months) {
            throw rangeError({
                functionName,
                argumentName,
                requirement: 'free of months and years, or pass "relativeTo"',
                value: duration,
            });
        }

        length =
            ((duration.weeks ?? 0) * 7 + (duration.days ?? 0)) *
                MILLISECONDS_PER_DAY +
            clockMilliseconds(duration);
    } else {
        const start = readDateInput({
            functionName,
            value: relativeTo,
            timeZone,
        });
        if (start === undefined) return undefined;

        length = elapsedMilliseconds({
            functionName,
            epochMilliseconds: start.getTime(),
            duration,
            timeZone,
        });
    }

    return Number.isFinite(length) ? length : undefined;
}
