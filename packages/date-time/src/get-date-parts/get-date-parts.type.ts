import type { DateInputType } from "../types/date-input.type.js";

export type GetDatePartsArgumentsType = {
    /** The instant to read. */
    date: DateInputType;
    /**
     * An IANA time zone name, `"UTC"`, or a fixed offset
     * (`+05:30`, `+0530`, or `+05`).
     *
     * @defaultValue The system time zone, read on each call.
     */
    timeZone?: string;
};
