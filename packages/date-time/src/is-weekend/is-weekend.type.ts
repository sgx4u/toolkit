import type { DateInputType } from "../types/date-input.type.js";
import type { TimeZoneOptionsType } from "../types/options.type.js";
import type { WeekdayType } from "../types/time.type.js";

export type IsWeekendArgumentsType = TimeZoneOptionsType & {
    /** The date to test. */
    date: DateInputType;
    /**
     * ISO weekdays that are open. Every other weekday is a weekend.
     *
     * @defaultValue `[1, 2, 3, 4, 5]`
     */
    workingDays?: readonly WeekdayType[];
};
