import type { WeekdayType } from "../types/time.type.js";

export type GetNthWeekdayOfMonthArgumentsType = {
    /** The Gregorian year. */
    year: number;
    /** The month, from 1 through 12. */
    month: number;
    /** ISO weekday, Monday `1` through Sunday `7`. */
    weekday: WeekdayType;
    /** An integer from 1 through 5, or from -5 through -1. */
    occurrence: number;
    /**
     * An IANA time zone name, `"UTC"`, or a fixed offset (`+05:30`, `+0530`,
     * or `+05`). The result is the start of that day in this zone.
     *
     * @defaultValue The system time zone, read on each call.
     */
    timeZone?: string;
};
