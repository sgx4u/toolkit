import type { DateInputType } from "../types/date-input.type.js";

export type IsDaylightSavingTimeArgumentsType = {
    /** The instant to test. */
    date: DateInputType;
    /**
     * Zone used for the offset comparison.
     *
     * @defaultValue The system time zone.
     */
    timeZone?: string;
};
