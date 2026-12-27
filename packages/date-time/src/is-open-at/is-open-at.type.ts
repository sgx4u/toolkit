import type { DateInputType } from "../types/date-input.type.js";
import type { WeeklyScheduleType } from "../types/schedule.type.js";

export type IsOpenAtArgumentsType = {
    /** The instant to test. */
    date: DateInputType;
    /** Weekly hours and optional closures. */
    schedule: WeeklyScheduleType;
    /**
     * Zone used to read the schedule.
     *
     * @defaultValue The system time zone.
     */
    timeZone?: string;
};
