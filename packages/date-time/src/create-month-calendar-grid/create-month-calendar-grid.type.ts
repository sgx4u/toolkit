import type { WeekdayType } from "../types/time.type.js";

/** How a month is laid out as weeks. */
export type MonthCalendarOptionsType = {
    /**
     * An IANA time zone name, `"UTC"`, or a fixed offset (`+05:30`, `+0530`,
     * or `+05`). Each grid day is the start of that day in this zone.
     *
     * @defaultValue The system time zone, read on each call.
     */
    timeZone?: string;
    /**
     * ISO weekday number that starts the week. `1` is Monday.
     *
     * @defaultValue `1`
     */
    weekStartsOn?: WeekdayType;
    /**
     * Whether the grid always has six weeks.
     *
     * @defaultValue `false`
     */
    fixedWeekCount?: boolean;
};

export type CreateMonthCalendarGridArgumentsType = MonthCalendarOptionsType & {
    /** The Gregorian year. */
    year: number;
    /** The month, from 1 through 12. */
    month: number;
};
