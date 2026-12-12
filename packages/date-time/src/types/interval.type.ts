import type { DateInputType } from "./date-input.type.js";

/**
 * A half-open range of instants, `[start, end)`.
 *
 * `start` equal to `end` is an empty interval and is valid. `end` before
 * `start` is not.
 */
export type IntervalType = {
    /** The first instant. The interval includes it. */
    start: Date;
    /** The instant where the interval ends. The interval excludes it. */
    end: Date;
};

/**
 * An interval as a caller may write it. Each side is a `Date`, a timestamp,
 * or a date string, and a date-only string is midnight in the call's
 * `timeZone`.
 */
export type IntervalInputType = {
    /** The first instant. The interval includes it. */
    start: DateInputType;
    /** The instant where the interval ends. The interval excludes it. */
    end: DateInputType;
};
