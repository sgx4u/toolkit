/** One cell of a month grid. */
export type MonthCalendarDayType = {
    /** The start of the day in the zone. */
    date: Date;
    /** Whether the day is in the month, and not a leading or trailing day. */
    isInMonth: boolean;
};

/** Seven days of a month grid, starting on the requested weekday. */
export type MonthCalendarWeekType = {
    /** The seven days, in order. */
    days: MonthCalendarDayType[];
};

/** The weeks that cover one month, including leading and trailing days. */
export type MonthCalendarGridType = {
    /** The Gregorian year of the month. */
    year: number;
    /** The month, from 1 through 12. */
    month: number;
    /** The weeks, in order. */
    weeks: MonthCalendarWeekType[];
};
