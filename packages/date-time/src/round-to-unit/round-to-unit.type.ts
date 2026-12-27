import type { DateInputType } from "../types/date-input.type.js";
import type { TimeUnitType, WeekdayType } from "../types/time.type.js";

export type RoundToUnitArgumentsType = {
    /** The instant to round. */
    date: DateInputType;
    /** The unit to round to. A time unit, or `"decade"`. */
    unit: TimeUnitType | "decade";
    /**
     * How many units form one step. For minutes, `15` rounds to the quarter hour.
     *
     * @defaultValue `1`
     */
    increment?: number;
    /**
     * `"nearest"` at the halfway point moves later.
     *
     * @defaultValue `"nearest"`
     */
    mode?: "nearest" | "down" | "up";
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
