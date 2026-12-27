import type { DateInputType } from "../types/date-input.type.js";

export type GetTimeOfDayArgumentsType = {
    /** The instant to read. */
    date: DateInputType;
    /**
     * Zone used to read wall-clock fields.
     *
     * @defaultValue The system time zone, read on each call.
     */
    timeZone?: string;
};
