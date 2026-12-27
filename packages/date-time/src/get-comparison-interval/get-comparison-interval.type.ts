import type { IntervalInputType } from "../types/interval.type.js";

export type GetComparisonIntervalArgumentsType = {
    /** The reporting period, `[start, end)`. It must not be empty. */
    interval: IntervalInputType;
    /**
     * `"previousPeriod"` is the period that ends where `interval` starts.
     * `"previousYear"` is `interval` one calendar year earlier.
     */
    compareTo: "previousPeriod" | "previousYear";
    /**
     * An IANA time zone name, `"UTC"`, or a fixed offset (`+05:30`,
     * `+0530`, or `+05`). Days, months and years are read in this zone,
     * and a date-only `start` or `end` is midnight in this zone.
     *
     * @defaultValue The system time zone, read on each call.
     */
    timeZone?: string;
};
