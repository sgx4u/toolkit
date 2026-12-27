import type { IntervalInputType } from "../types/interval.type.js";

export type GetTimeZoneTransitionsArgumentsType = {
    /** The half-open interval to scan. A date-only string is midnight in `timeZone`. */
    interval: IntervalInputType;
    /** An IANA name or a fixed offset. */
    timeZone: string;
};
