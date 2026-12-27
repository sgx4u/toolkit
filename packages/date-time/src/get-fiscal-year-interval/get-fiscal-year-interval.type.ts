import type { FiscalYearOptionsType } from "../types/options.type.js";

export type GetFiscalYearIntervalArgumentsType = FiscalYearOptionsType & {
    /** The fiscal year label, such as 2027 for an April-to-March year. */
    fiscalYear: number;
    /**
     * An IANA time zone name, `"UTC"`, or a fixed offset (`+05:30`, `+0530`,
     * or `+05`). Midnight of the fiscal year is midnight in this zone.
     *
     * @defaultValue The system time zone, read on each call.
     */
    timeZone?: string;
};
