import type { DateInputType } from "../types/date-input.type.js";
import type { TimeZoneOptionsType } from "../types/options.type.js";

/** How much of an ISO date-time to write. */
export type FormatIsoDateTimeOptionsType = TimeZoneOptionsType & {
    /**
     * The smallest field written after the minute.
     *
     * @defaultValue `"millisecond"`
     */
    precision?: "minute" | "second" | "millisecond";
    /**
     * Whether to append `[zone]` for an IANA time zone.
     *
     * @defaultValue `false`
     */
    includeTimeZoneName?: boolean;
};

export type FormatIsoDateTimeArgumentsType = FormatIsoDateTimeOptionsType & {
    /** The instant to format. */
    date: DateInputType;
};
