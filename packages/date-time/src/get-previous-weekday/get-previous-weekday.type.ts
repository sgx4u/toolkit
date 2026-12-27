import type { DateInputType } from "../types/date-input.type.js";
import type { WeekdayType } from "../types/time.type.js";

export type GetPreviousWeekdayArgumentsType = {
    /** The date to step from. */
    date: DateInputType;
    /** ISO weekday, Monday `1` through Sunday `7`. */
    weekday: WeekdayType;
    /**
     * When `true`, a date that is already that weekday returns the start of
     * that day.
     *
     * @defaultValue `false`
     */
    includeCurrentDay?: boolean;
    /**
     * An IANA time zone name, `"UTC"`, or a fixed offset (`+05:30`, `+0530`,
     * or `+05`). The result is the start of the chosen day in this zone.
     *
     * @defaultValue The system time zone, read on each call.
     */
    timeZone?: string;
};
