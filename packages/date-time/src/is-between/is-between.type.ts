import type { DateInputType } from "../types/date-input.type.js";
import type { TimeZoneOptionsType } from "../types/options.type.js";

export type IsBetweenArgumentsType = TimeZoneOptionsType & {
    /** The date to test. */
    date: DateInputType;
    /** One end of the range. */
    start: DateInputType;
    /** The other end of the range. */
    end: DateInputType;
    /**
     * Whether the start instant itself counts.
     *
     * @defaultValue `true`
     */
    includeStart?: boolean;
    /**
     * Whether the end instant itself counts.
     *
     * @defaultValue `true`
     */
    includeEnd?: boolean;
};
