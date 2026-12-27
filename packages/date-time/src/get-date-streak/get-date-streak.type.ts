import type { DateInputType } from "../types/date-input.type.js";
import type { TimeZoneOptionsType } from "../types/options.type.js";
import type { WeekdayType } from "../types/time.type.js";

/** One run of consecutive active calendar days. */
export type DateStreakRunType = {
    /** How many active days the run holds. Rest days are not counted. */
    length: number;
    /** The start of the first active day of the run, in the call's zone. */
    start: Date;
    /** The start of the last active day of the run, in the call's zone. */
    end: Date;
};

/**
 * The current streak and the longest streak of a list of activity dates.
 *
 * `current` or `longest` is `undefined` when that streak does not exist.
 */
export type DateStreakType = {
    /**
     * The run that ends on the calendar day of `date`, or on the previous
     * day that can hold a streak.
     */
    current: DateStreakRunType | undefined;
    /** The longest run in the activity up to `date`. */
    longest: DateStreakRunType | undefined;
};

export type GetDateStreakArgumentsType = TimeZoneOptionsType & {
    /** Instants of activity. Several on one calendar day count once. */
    dates: readonly DateInputType[];
    /**
     * The instant the streak is measured at. Activity after this instant is
     * ignored.
     */
    date: DateInputType;
    /**
     * ISO weekdays that neither break nor lengthen a run, Monday `1`
     * through Sunday `7`. A weekday-only habit uses `[6, 7]`.
     *
     * @defaultValue `[]`
     */
    restDays?: readonly WeekdayType[];
};
