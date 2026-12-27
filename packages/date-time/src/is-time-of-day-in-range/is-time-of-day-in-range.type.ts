import type { TimeOfDayType, TimeRangeType } from "../types/time.type.js";

export type IsTimeOfDayInRangeArgumentsType = {
    /** The time to test. */
    time: TimeOfDayType;
    /** The start and end, as text or a time of day. */
    range: TimeRangeType;
    /**
     * Whether the end instant of the range counts.
     *
     * @defaultValue `false`
     */
    includeEnd?: boolean;
};
