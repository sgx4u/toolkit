/**
 * A parsed cron schedule.
 *
 * Day-of-week numbers follow cron: `0` and `7` are Sunday, normalized to
 * `0`. When both the day of the month and the day of the week are lists
 * rather than `"any"`, a time matches if either field matches, unless
 * `matchesBothDayFields` is `true`.
 */
export type CronScheduleType = {
    /** The expression text, trimmed and with its spaces collapsed. */
    expression: string;
    /** The seconds of the minute that run, from `0` through `59`. */
    seconds: readonly number[];
    /** The minutes of the hour that run, from `0` through `59`. */
    minutes: readonly number[];
    /** The hours of the day that run, from `0` through `23`. */
    hours: readonly number[];
    /** The days of the month that run, from `1` through `31`, or `"any"` for `*` and `?`. */
    daysOfMonth: readonly number[] | "any";
    /** The months that run, from `1` for January through `12`. */
    months: readonly number[];
    /** The days of the week that run, from `0` for Sunday through `6`, or `"any"` for `*` and `?`. */
    daysOfWeek: readonly number[] | "any";
    /**
     * Days counted back from the last day of the month, from `L` and `L-n`.
     * `L` is `0` and `L-2` is `2`.
     */
    lastDayOffsets?: readonly number[];
    /** The day of the month that `W` moves to the nearest weekday, from `1` through `31`. */
    nearestWeekdayToDay?: number;
    /** Whether `LW` runs on the last weekday of the month. */
    lastWeekdayOfMonth: boolean;
    /**
     * `true` when a day field starts with `*`, as in a step over `*`: a day
     * must then match the day of the month and the day of the week.
     */
    matchesBothDayFields?: boolean;
    /** The `#` entries, such as `1#2` for the second Monday of the month. */
    nthWeekdayOfMonth?: readonly {
        /** The day of the week, from `0` for Sunday through `6`. */
        dayOfWeek: number;
        /** Which one of the month, from `1` through `5`. */
        occurrence: number;
    }[];
    /** The days of the week that run on their last occurrence in the month, from `nL`. */
    lastWeekdayOfWeekInMonth?: readonly number[];
};
