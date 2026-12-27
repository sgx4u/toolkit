import type { DurationType } from "../types/duration.type.js";
import type { DateInputType } from "../types/date-input.type.js";
import type { TimeUnitType, WeekdayType } from "../types/time.type.js";

/** How dates are stepped through an interval. */
export type ListDatesInIntervalOptionsType = {
    /**
     * An IANA time zone name, `"UTC"`, or a fixed offset (`+05:30`,
     * `+0530`, or `+05`).
     *
     * @defaultValue The system time zone, read on each call.
     */
    timeZone?: string;
    /**
     * ISO weekday number that starts the week. `1` is Monday.
     *
     * @defaultValue 1
     */
    weekStartsOn?: WeekdayType;
    /**
     * The distance between dates.
     *
     * @defaultValue `{ days: 1 }`
     */
    step?: DurationType;
    /**
     * When set, the first date is the first start of this unit at or after
     * the interval start.
     */
    alignToUnit?: TimeUnitType;
};

export type ListDatesInIntervalArgumentsType =
    ListDatesInIntervalOptionsType & {
        /** The inclusive start of the half-open interval. */
        start: DateInputType;
        /** The exclusive end of the half-open interval. */
        end: DateInputType;
    };
