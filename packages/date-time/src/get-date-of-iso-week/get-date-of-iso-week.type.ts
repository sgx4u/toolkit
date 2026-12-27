import type { WeekdayType } from "../types/time.type.js";

export type GetDateOfIsoWeekArgumentsType = {
    /** The ISO week-numbering year. */
    year: number;
    /**
     * The ISO week, from 1 through the number of ISO weeks in `year`
     * (`52` or `53`).
     */
    week: number;
    /**
     * ISO weekday, Monday `1` through Sunday `7`.
     *
     * @defaultValue `1`
     */
    weekday?: WeekdayType;
    /**
     * An IANA time zone name, `"UTC"`, or a fixed offset (`+05:30`, `+0530`,
     * or `+05`). The result is the start of that day in this zone.
     *
     * @defaultValue The system time zone, read on each call.
     */
    timeZone?: string;
};
