import type { DateInputType } from "../types/date-input.type.js";
import type { WeekdayType } from "../types/time.type.js";

export type GetWeekYearArgumentsType = {
    /** The date to read. */
    date: DateInputType;
    /**
     * An IANA time zone name, `"UTC"`, or a fixed offset (`+05:30`, `+0530`,
     * or `+05`). The week-year is the wall-clock week-year in this zone.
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
     * How many days of the year the first week must contain.
     *
     * @defaultValue `1`
     */
    minimumDaysInFirstWeek?: number;
};
