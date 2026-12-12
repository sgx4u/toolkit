/**
 * A parsed cron schedule.
 *
 * Day-of-week numbers follow cron: `0` and `7` are Sunday, normalized to
 * `0`. When both the day of the month and the day of the week are lists
 * rather than `"any"`, a time matches if either field matches.
 */
export type CronScheduleType = {
    expression: string;
    seconds: readonly number[];
    minutes: readonly number[];
    hours: readonly number[];
    daysOfMonth: readonly number[] | "any";
    months: readonly number[];
    daysOfWeek: readonly number[] | "any";
    /**
     * Days counted back from the last day of the month, from `L` and `L-n`.
     * `L` is `0` and `L-2` is `2`.
     */
    lastDayOffsets?: readonly number[];
    nearestWeekdayToDay?: number;
    lastWeekdayOfMonth: boolean;
    nthWeekdayOfMonth?: readonly { dayOfWeek: number; occurrence: number }[];
    lastWeekdayOfWeekInMonth?: readonly number[];
};
