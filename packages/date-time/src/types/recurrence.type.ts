import type { WeekdayType } from "./time.type.js";

/** How often a recurrence repeats. */
export type RecurrenceFrequencyType =
    | "yearly"
    | "monthly"
    | "weekly"
    | "daily"
    | "hourly"
    | "minutely"
    | "secondly";

/**
 * One weekday in a recurrence rule. `occurrence` is the ordinal used by
 * `BYDAY`, such as `2` for the second Monday or `-1` for the last Friday.
 */
export type RecurrenceWeekdayType = {
    /** The weekday, from 1 for Monday through 7 for Sunday. */
    weekday: WeekdayType;
    /** Which one of its month or year. Every one when left out. */
    occurrence?: number;
};

/**
 * A recurrence rule in the shape of RFC 5545, plus extra and excluded dates.
 *
 * `timeZone` absent means the rule is floating and is evaluated in UTC.
 * `count` and `until` cannot both be set. Every function that takes a rule
 * returns `undefined` when the rule breaks RFC 5545:
 * a value out of range, an empty list, or a part the frequency cannot take,
 * such as `byYearDay` on a daily rule or a numbered `byWeekday` on a weekly one.
 */
export type RecurrenceRuleType = {
    /** The first instant the rule can produce. */
    start: Date;
    /**
     * The time zone the rule is evaluated in.
     *
     * @defaultValue `"UTC"`. The rule is floating.
     */
    timeZone?: string;
    /** How often the rule repeats. */
    frequency: RecurrenceFrequencyType;
    /**
     * Number of frequency steps between occurrences.
     *
     * @defaultValue `1`
     */
    interval?: number;
    /**
     * Stop after this many occurrences.
     *
     * @defaultValue No count limit. Cannot be combined with `until`.
     */
    count?: number;
    /**
     * The last instant that may be included.
     *
     * @defaultValue No end. Cannot be combined with `count`.
     */
    until?: Date;
    /**
     * Weekday the week starts on, the `WKST` part.
     *
     * @defaultValue `1`
     */
    weekStart?: WeekdayType;
    /** Months to keep, from 1 through 12. The `BYMONTH` part. */
    byMonth?: readonly number[];
    /**
     * Week numbers to keep, from 1 through 53 or -53 through -1. The
     * `BYWEEKNO` part. They are ISO weeks unless `weekStart` is another day.
     * Without a part that names the day, it is the weekday of `start`.
     */
    byWeekNumber?: readonly number[];
    /** Days of the year to keep, from 1 through 366 or -366 through -1. The `BYYEARDAY` part. */
    byYearDay?: readonly number[];
    /** Days of the month to keep. The `BYMONTHDAY` part. */
    byMonthDay?: readonly number[];
    /** Weekdays to keep. The `BYDAY` part. */
    byWeekday?: readonly RecurrenceWeekdayType[];
    /** Hours to keep, from 0 through 23. The `BYHOUR` part. */
    byHour?: readonly number[];
    /** Minutes to keep, from 0 through 59. The `BYMINUTE` part. */
    byMinute?: readonly number[];
    /** Seconds to keep, from 0 through 59. The `BYSECOND` part. */
    bySecond?: readonly number[];
    /** Positions to keep after the other filters. The `BYSETPOS` part. */
    bySetPosition?: readonly number[];
    /**
     * Extra instants to include, the `RDATE` lines. `count` does not count
     * them, and one before `start` is ignored.
     */
    additionalDates?: readonly Date[];
    /**
     * Instants to leave out, the `EXDATE` lines. They are removed after
     * `count` has counted the rule's occurrences.
     */
    excludedDates?: readonly Date[];
};
