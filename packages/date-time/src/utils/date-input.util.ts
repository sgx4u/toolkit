import type { DateInputType } from "../types/date-input.type.js";
import type { DisambiguationType } from "../types/options.type.js";
import { isDateValue } from "./date-value.util.js";
import { parseStrictDateString } from "./date-string.util.js";
import { utcEpochMilliseconds } from "./gregorian.util.js";
import type { GregorianPartsType } from "./gregorian.util.js";
import {
    instantFromWallTime,
    maximumEpochMilliseconds,
    readDateParts,
    resolveTimeZone,
} from "./time-zone.util.js";

/**
 * The reference instant of a function with a `now` option.
 *
 * @returns A new `Date`, or `undefined` when `now` is not a real date or `timeZone` is not usable.
 */
export function readNowInput({
    now,
    timeZone,
}: {
    now: DateInputType | undefined;
    timeZone: string;
}): Date | undefined {
    if (now === undefined) return new Date(Date.now());

    return readDateInput({ value: now, timeZone });
}

/**
 * A new `Date` for a `DateInputType`, or `undefined` when the value is not a
 * real date.
 *
 * A date-only string is midnight in `timeZone`, and a day that zone skipped
 * whole gives `undefined`. An unusable time zone
 * gives `undefined` for a date-only string.
 */
export function readDateInput({
    value,
    timeZone,
}: {
    value: unknown;
    timeZone?: string | undefined;
}): Date | undefined {
    if (isDateValue(value)) return dateFromInstant(value.getTime());
    if (typeof value === "number") return dateFromInstant(value);
    if (typeof value !== "string") return undefined;

    const parsed = parseStrictDateString(value);
    if (parsed === undefined) return undefined;

    const { offsetMinutes, ...parts } = parsed;
    if (offsetMinutes !== undefined) {
        return dateFromInstant(
            utcEpochMilliseconds(parts) - offsetMinutes * 60_000,
        );
    }

    const zone = resolveTimeZone({ timeZone });
    if (zone === undefined) return undefined;

    return dateFromWrittenWallTime({
        parts,
        timeZone: zone,
        disambiguation: "compatible",
    });
}

/**
 * The date for a wall-clock time read from text, or `undefined` when it
 * cannot be placed on the day the text names.
 *
 * A zone that skipped a whole day has no instant on it: the time lands on
 * the following day, so the text names no real date there.
 */
export function dateFromWrittenWallTime({
    parts,
    timeZone,
    disambiguation,
}: {
    parts: GregorianPartsType;
    timeZone: string;
    disambiguation: DisambiguationType;
}): Date | undefined {
    const date = dateFromWallTime({ parts, timeZone, disambiguation });
    if (date === undefined) return undefined;

    const landed = readDateParts({
        epochMilliseconds: date.getTime(),
        timeZone,
    });

    return landed.day === parts.day ? date : undefined;
}

/**
 * The date for a wall-clock time, or `undefined` when it cannot be placed.
 *
 * A time that a zone skips or repeats under `"reject"`, and a time outside
 * the `Date` range, have no instant.
 */
export function dateFromWallTime({
    parts,
    timeZone,
    disambiguation,
}: {
    parts: GregorianPartsType;
    timeZone: string;
    disambiguation: DisambiguationType;
}): Date | undefined {
    const instant = instantFromWallTime({
        parts,
        timeZone,
        disambiguation,
    });
    if (instant === undefined) return undefined;

    return dateFromInstant(instant);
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
