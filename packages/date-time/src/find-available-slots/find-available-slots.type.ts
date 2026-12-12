import type { DurationType } from "../types/duration.type.js";
import type { IntervalInputType } from "../types/interval.type.js";
import type { TimeZoneOptionsType } from "../types/options.type.js";
import type { TimeRangeType } from "../types/time.type.js";

export type FindAvailableSlotsArgumentsType = TimeZoneOptionsType & {
    /** Intervals that are already taken. */
    busy: readonly IntervalInputType[];
    /** The window that may contain slots. */
    within: IntervalInputType;
    /** The exact length of every returned slot. */
    slotDuration: DurationType;
    /**
     * How far the start of the next slot moves. Defaults to `slotDuration`.
     */
    step?: DurationType;
    /** When set, a slot must lie inside this window on its calendar day. */
    dailyWindow?: TimeRangeType;
};
