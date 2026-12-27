import type { DurationType } from "../types/duration.type.js";
import { MILLISECONDS_PER_DAY } from "../constants/time.constant.js";

/** Duration fields, largest first. */
export const durationFieldNames = [
    "years",
    "months",
    "weeks",
    "days",
    "hours",
    "minutes",
    "seconds",
    "milliseconds",
] as const;

/** One field of a {@link DurationType}. */
export type DurationFieldNameType = (typeof durationFieldNames)[number];

const calendarFieldNames: ReadonlySet<DurationFieldNameType> =
    /* @__PURE__ */ new Set(["years", "months", "weeks", "days"]);

/**
 * A finite millisecond count or a valid duration.
 *
 * @returns The same value, or `undefined` when it is neither.
 */
export function readDurationOrMilliseconds(
    value: DurationType | number,
): DurationType | number | undefined {
    if (typeof value !== "number") return readDuration(value);

    return Number.isFinite(value) ? value : undefined;
}

/**
 * A duration object, or `undefined` when the value is not one.
 *
 * Unknown fields, mixed signs, and non-finite numbers are invalid data. A
 * field that is `undefined` is left out.
 *
 * @returns The same object when it is valid.
 */
export function readDuration(value: DurationType): DurationType | undefined {
    return isDurationValue(value) ? value : undefined;
}

/**
 * Elapsed milliseconds of the clock fields.
 *
 * Years, months, weeks, and days are ignored. A fractional hour counts.
 * A decimal fraction is not exact in binary, `1.001 * 1000` is
 * `1000.9999999999999`, so the total is cut to 15 digits. A total from 1e12
 * up has no room for that noise, and cutting it would lose real digits.
 *
 * @returns The signed clock length in milliseconds.
 */
export function clockMilliseconds(duration: DurationType): number {
    const total =
        (duration.hours ?? 0) * 3_600_000 +
        (duration.minutes ?? 0) * 60_000 +
        (duration.seconds ?? 0) * 1_000 +
        (duration.milliseconds ?? 0);

    return Math.abs(total) < 1e12 ? Number(total.toPrecision(15)) : total;
}

/**
 * A duration with every present field's sign flipped.
 *
 * @returns A new duration. Zero fields stay zero.
 */
export function negatedDuration(duration: DurationType): DurationType {
    const negated: DurationType = {};
    for (const fieldName of durationFieldNames) {
        const fieldValue = duration[fieldName];
        if (fieldValue !== undefined) negated[fieldName] = 0 - fieldValue;
    }

    return negated;
}

/**
 * The length of a duration without years or months, in milliseconds, with
 * weeks of 7 days and days of 24 hours.
 */
export function fixedLengthMilliseconds(duration: DurationType): number {
    return (
        ((duration.weeks ?? 0) * 7 + (duration.days ?? 0)) *
            MILLISECONDS_PER_DAY +
        clockMilliseconds(duration)
    );
}

/** Whether any calendar field is non-zero. */
export function hasCalendarUnits(duration: DurationType): boolean {
    return (
        (duration.years ?? 0) !== 0 ||
        (duration.months ?? 0) !== 0 ||
        (duration.weeks ?? 0) !== 0 ||
        (duration.days ?? 0) !== 0
    );
}

/** Whether any field is negative. */
export function isNegativeDuration(duration: DurationType): boolean {
    return durationFieldNames.some((name) => (duration[name] ?? 0) < 0);
}

/**
 * Whether `value` is a duration: known fields, finite numbers, one sign.
 *
 * The empty object is a zero duration. An instance of a class is not a
 * duration, because a `Date` or a `Temporal.Duration` has no fields of its
 * own and would read as zero. A fraction is allowed only on the
 * smallest non-zero field, and only when that field is a clock unit.
 */
export function isDurationValue(value: unknown): value is DurationType {
    if (value === null || typeof value !== "object") return false;

    // The second step finds `Object.prototype`, also from another realm.
    const prototype = Object.getPrototypeOf(value) as object | null;
    if (prototype !== null && Object.getPrototypeOf(prototype) !== null) {
        return false;
    }

    for (const [key, fieldValue] of Object.entries(value)) {
        if (fieldValue === undefined) continue;
        if (!isDurationFieldName(key) || !Number.isFinite(fieldValue)) {
            return false;
        }
    }

    const duration = value as DurationType;
    const present = durationFieldNames.filter((name) => duration[name]);
    const smallest = present.at(-1);

    return present.every((name) => {
        const amount = duration[name] as number;

        return (
            amount > 0 === (duration[present[0] ?? name] as number) > 0 &&
            (Number.isInteger(amount) ||
                (name === smallest && !calendarFieldNames.has(name)))
        );
    });
}

/** Whether `key` names a duration field. */
function isDurationFieldName(key: string): key is DurationFieldNameType {
    return (durationFieldNames as readonly string[]).includes(key);
}

/**
 * Whether a duration can be a repeating step.
 *
 * A step must move time forward: a calendar step needs a positive unit and
 * a clock step needs at least one millisecond.
 */
export function isUsableStep(duration: DurationType): boolean {
    return hasCalendarUnits(duration)
        ? (duration.years ?? 0) > 0 ||
              (duration.months ?? 0) > 0 ||
              (duration.weeks ?? 0) > 0 ||
              (duration.days ?? 0) > 0
        : clockMilliseconds(duration) >= 1;
}
