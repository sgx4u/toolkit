import type { DateInputType } from "../types/date-input.type.js";
import type { DisambiguationType } from "../types/options.type.js";
import type { DatePartsInputType } from "../types/time.type.js";

export type ConvertToTimeZoneArgumentsType = {
    /**
     * The time to show. A `Date`, a number of milliseconds, or an ISO
     * date-time with an offset is an instant. A `YYYY-MM-DD` string is
     * midnight in `fromTimeZone`. Wall-clock fields
     * `{ year, month?, day?, hour?, minute?, second?, millisecond? }` are
     * that clock reading in `fromTimeZone`.
     */
    date: DateInputType | DatePartsInputType;
    /**
     * An IANA time zone name, `"UTC"`, or a fixed offset (`+05:30`, `+0530`,
     * or `+05`). The result is the wall-clock time in this zone.
     */
    timeZone: string;
    /**
     * The zone a date-only string or wall-clock fields are in. It has no
     * effect on an instant.
     *
     * @defaultValue The system time zone, read on each call.
     */
    fromTimeZone?: string;
    /**
     * Which instant to use when wall-clock fields name a time the source
     * zone skipped or repeated.
     *
     * @defaultValue `"compatible"`
     */
    disambiguation?: DisambiguationType;
};
