/**
 * ISO weekday number. `1` is Monday and `7` is Sunday.
 */
export type WeekdayType = 1 | 2 | 3 | 4 | 5 | 6 | 7;

/**
 * A calendar or clock unit used by arithmetic, differences, and rounding.
 *
 * `"decade"` is not a member. `startOfUnit` and `endOfUnit` accept it on
 * their own.
 */
export type TimeUnitType =
    | "year"
    | "quarter"
    | "month"
    | "week"
    | "day"
    | "hour"
    | "minute"
    | "second"
    | "millisecond";

/** A unit measured on the calendar rather than as elapsed time. */
export type CalendarUnitType = "year" | "quarter" | "month" | "week" | "day";

/** A unit measured as elapsed time. */
export type ClockUnitType = "hour" | "minute" | "second" | "millisecond";

/**
 * A proleptic Gregorian calendar date. Months are `1` through `12`.
 */
export type CalendarDateType = {
    /** The proleptic Gregorian year. */
    year: number;
    /** The month, from 1 through 12. */
    month: number;
    /** The day of the month, from 1 through the length of that month. */
    day: number;
};

/**
 * A time of day on a 24-hour clock. `hour` is `0` through `23`.
 */
export type TimeOfDayType = {
    /** The hour, from 0 through 23. */
    hour: number;
    /** The minute, from 0 through 59. */
    minute: number;
    /** The second, from 0 through 59. */
    second: number;
    /** The millisecond, from 0 through 999. */
    millisecond: number;
};

/**
 * A daily window. When `end` is earlier than or equal to `start`, the
 * window continues past midnight into the next day.
 */
export type TimeRangeType = {
    /** The first moment of the window, as `"09:00"` or its fields. */
    start: string | TimeOfDayType;
    /** The moment the window ends, as `"17:30"` or its fields. */
    end: string | TimeOfDayType;
};

/**
 * Wall-clock fields of one instant in one time zone.
 *
 * `weekday` is the ISO number, Monday `1` through Sunday `7`.
 * `offsetMinutes` is the zone's offset from UTC and may include a
 * fraction when the historical offset is not a whole minute.
 */
export type DatePartsType = CalendarDateType &
    TimeOfDayType & {
        /** The ISO weekday, Monday `1` through Sunday `7`. */
        weekday: WeekdayType;
        /** Minutes ahead of UTC. A historical offset may include a fraction. */
        offsetMinutes: number;
    };

/**
 * Fields used to build an instant. Omitted fields use their minimum:
 * month `1`, day `1`, and time `0`.
 */
export type DatePartsInputType = {
    /** The proleptic Gregorian year. */
    year: number;
    /**
     * The month, from 1 through 12.
     *
     * @defaultValue `1`
     */
    month?: number | undefined;
    /**
     * The day of the month.
     *
     * @defaultValue `1`
     */
    day?: number | undefined;
    /**
     * The hour, from 0 through 23.
     *
     * @defaultValue `0`
     */
    hour?: number | undefined;
    /**
     * The minute, from 0 through 59.
     *
     * @defaultValue `0`
     */
    minute?: number | undefined;
    /**
     * The second, from 0 through 59.
     *
     * @defaultValue `0`
     */
    second?: number | undefined;
    /**
     * The millisecond, from 0 through 999.
     *
     * @defaultValue `0`
     */
    millisecond?: number | undefined;
};
