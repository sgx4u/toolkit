import type { DateInputType } from "../types/date-input.type.js";

export type GetTimeZoneDifferenceArgumentsType = {
    /** The zone being compared. */
    firstTimeZone: string;
    /** The zone it is compared with. */
    secondTimeZone: string;
    /**
     * The instant at which the offsets are read.
     *
     * @defaultValue The current time, read on each call.
     */
    at?: DateInputType;
};
