import type { DateInputType } from "../types/date-input.type.js";
import type { FiscalYearOptionsType } from "../types/options.type.js";

export type GetFiscalYearArgumentsType = FiscalYearOptionsType & {
    /** The date to label. */
    date: DateInputType;
    /**
     * An IANA time zone name, `"UTC"`, or a fixed offset (`+05:30`, `+0530`,
     * or `+05`). The fiscal year is the wall-clock year in this zone.
     *
     * @defaultValue The system time zone, read on each call.
     */
    timeZone?: string;
};
