import type { DateInputType } from "../types/date-input.type.js";

export type GetIsoWeekArgumentsType = {
    /** The date to read. */
    date: DateInputType;
    /**
     * An IANA time zone name, `"UTC"`, or a fixed offset (`+05:30`, `+0530`,
     * or `+05`). The ISO week is the wall-clock week in this zone.
     *
     * @defaultValue The system time zone, read on each call.
     */
    timeZone?: string;
};
