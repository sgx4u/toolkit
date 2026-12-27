import type { DateInputType } from "../types/date-input.type.js";
import type { TimeUnitType, WeekdayType } from "../types/time.type.js";

export type StartOfUnitArgumentsType = {
    /** The instant to align. */
    date: DateInputType;
    /** A time unit, or `"decade"`. */
    unit: TimeUnitType | "decade";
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
