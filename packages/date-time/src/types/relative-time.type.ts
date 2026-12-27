import type { TimeUnitType } from "./time.type.js";

/**
 * A signed relative-time value. Negative means the past.
 */
export type RelativeTimePartsType = {
    /** The signed number of units. */
    value: number;
    /** The unit that is counted. */
    unit: TimeUnitType;
};

/**
 * A countdown that never goes negative.
 *
 * After the target instant, every part is `0` and `isComplete` is `true`.
 */
export type CountdownPartsType = {
    /** Whole days of 24 hours. */
    days: number;
    /** Whole hours after the days. */
    hours: number;
    /** Whole minutes after the hours. */
    minutes: number;
    /** Whole seconds after the minutes. */
    seconds: number;
    /** Milliseconds after the seconds. */
    milliseconds: number;
    /** The whole time that is left, in milliseconds. */
    totalMilliseconds: number;
    /** Whether the target has been reached. */
    isComplete: boolean;
};
