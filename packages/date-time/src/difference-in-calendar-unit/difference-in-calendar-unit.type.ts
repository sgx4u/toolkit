import type { DateInputType } from "../types/date-input.type.js";
import type { CalendarUnitType, WeekdayType } from "../types/time.type.js";

export type DifferenceInCalendarUnitArgumentsType = {
    /** The end instant. */
    later: DateInputType;
    /** The start instant. */
    earlier: DateInputType;
    /** `"year"`, `"quarter"`, `"month"`, `"week"`, or `"day"`. */
    unit: CalendarUnitType;
    /**
     * An IANA time zone name, `"UTC"`, or a fixed offset
     * (`+05:30`, `+0530`, or `+05`).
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
};
