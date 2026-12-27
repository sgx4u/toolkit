import type { DateInputType } from "../types/date-input.type.js";

export type GetFiscalQuarterArgumentsType = {
    /** The date to read. */
    date: DateInputType;
    /**
     * Month the fiscal year starts, from `1` through `12`. April is `4`.
     */
    fiscalYearStartMonth: number;
    /**
     * Which calendar year labels the fiscal year. The quarter does not
     * depend on this label.
     *
     * @defaultValue `"end-year"`
     */
    fiscalYearLabel?: "start-year" | "end-year";
    /**
     * An IANA time zone name, `"UTC"`, or a fixed offset (`+05:30`, `+0530`,
     * or `+05`). The quarter is the wall-clock quarter in this zone.
     *
     * @defaultValue The system time zone, read on each call.
     */
    timeZone?: string;
};
