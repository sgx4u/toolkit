import type { DateInputType } from "../types/date-input.type.js";

export type GetDayOfYearArgumentsType = {
    /** The date to read. */
    date: DateInputType;
    /**
     * An IANA time zone name, `"UTC"`, or a fixed offset (`+05:30`, `+0530`,
     * or `+05`). The day of the year is the wall-clock day in this zone.
     *
     * @defaultValue The system time zone, read on each call.
     */
    timeZone?: string;
};
