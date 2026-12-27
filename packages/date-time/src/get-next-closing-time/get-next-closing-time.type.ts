import type { DateInputType } from "../types/date-input.type.js";
import type { WeeklyScheduleType } from "../types/schedule.type.js";

export type GetNextClosingTimeArgumentsType = {
    /** The instant to search from. */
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
