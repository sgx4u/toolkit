import { isDateValue } from "./date-value.util.js";
import { parseStrictDateString } from "./date-string.util.js";
import { rangeError, typeError } from "./error.util.js";
import { utcEpochMilliseconds } from "./gregorian.util.js";
import {
    instantFromWallTime,
    maximumEpochMilliseconds,
    resolveTimeZone,
} from "./time-zone.util.js";

/**
 * A new `Date` for a `DateInputType`.
 *
 * A date-only string is midnight in `timeZone`. A date-time string keeps
 * the offset written in the text. The input date is not mutated, and the
 * result is always a different object.
 *
 * @param argumentName - The parameter name used in an error.
 * @param timeZone - Zone for a date-only string. Omit it to use the system zone.
 * @throws {@link TypeError} When `value` is not a `Date`, number, or string.
 * @throws {@link RangeError} When `value` is not a real date, or the zone is not usable.
 */
export function resolveDateInput({
    functionName,
    value,
    argumentName,
    timeZone,
}: {
    value: unknown;
    argumentName: string;
    timeZone?: string | undefined;
    functionName: string;
}): Date {
    if (
        !isDateValue(value) &&
        typeof value !== "number" &&
        typeof value !== "string"
    ) {
        throw typeError({
            functionName,
            argumentName,
            requirement: "a Date, a millisecond timestamp, or a date string",
            value,
        });
    }

    const date = readDateInput({ functionName, value, timeZone });
    if (date === undefined) {
        throw rangeError({
            functionName,
            argumentName,
            requirement: "a valid date",
            value,
        });
    }

    return date;
}

/** @returns The current instant, read from `Date.now()` on each call. */
export function resolveNow(): Date {
    return new Date(Date.now());
}

/**
 * The reference instant of a function with a `now` option.
 *
 * @param now - The caller's value. Omit it to read the clock.
 * @param timeZone - Zone for a date-only string, already checked.
 * @returns A new `Date`, or `undefined` when `now` is not a real date.
 */
export function readNowInput({
    functionName,
    now,
    timeZone,
}: {
    now: unknown;
    timeZone: string;
    functionName: string;
}): Date | undefined {
    if (now === undefined) return resolveNow();

    return readDateInput({ functionName, value: now, timeZone });
}

/**
 * Whether `value` is a real date, without throwing.
 *
 * A `Date` from another realm counts when its time value is finite. A
 * string counts when `parseStrictDateString` accepts it, including an
 * offset written without a colon.
 */
export function isRealDate(value: unknown): boolean {
    return (
        readDateInput({
            functionName: "isRealDate",
            value,
            timeZone: "UTC",
        }) !== undefined
    );
}

/**
 * A new `Date` for a `DateInputType`, or `undefined` when the value is not a real date.
 *
 * A date-only string is midnight in `timeZone`. An unusable time zone still
 * throws, because a bad zone is a caller mistake rather than bad data.
 *
 * @param timeZone - Zone for a date-only string. Omit it to use the system zone.
 * @throws {@link RangeError} When `timeZone` is not a usable zone.
 * @throws {@link TypeError} When `timeZone` is not a string.
 */
export function readDateInput({
    functionName,
    value,
    timeZone,
}: {
    value: unknown;
    timeZone?: string | undefined;
    functionName: string;
}): Date | undefined {
    if (isDateValue(value)) return dateFromInstant(readTimeValue(value));
    if (typeof value === "number") return dateFromInstant(value);
    if (typeof value !== "string") return undefined;

    const parsed = parseStrictDateString(value);
    if (parsed === undefined) return undefined;

    const { offsetMinutes, ...parts } = parsed;
    if (offsetMinutes !== undefined) {
        return dateFromInstant(
            utcEpochMilliseconds({ ...parts, monthIndex: parts.month - 1 }) -
                offsetMinutes * 60_000,
        );
    }

    return dateFromInstant(
        instantFromWallTime({
            functionName,
            parts,
            timeZone: resolveTimeZone({ functionName, timeZone }),
            disambiguation: "compatible",
        }),
    );
}

/** @returns Its time value, or `NaN` when `getTime` throws. */
function readTimeValue(date: Date): number {
    try {
        return date.getTime();
    } catch {
        return Number.NaN;
    }
}

/**
 * The `Date` for a computed instant.
 *
 * Every result that arithmetic can push past the range of `Date` goes
 * through here, so a caller never receives an Invalid Date.
 *
 * @returns A new `Date`, or `undefined` when `Date` cannot store the instant.
 */
export function dateFromInstant(epochMilliseconds: number): Date | undefined {
    if (!(Math.abs(epochMilliseconds) <= maximumEpochMilliseconds)) {
        return undefined;
    }

    return new Date(epochMilliseconds);
}
