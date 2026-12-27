import type { DurationType } from "../types/duration.type.js";
import type { IntervalInputType } from "../types/interval.type.js";
import type { TimeRangeType } from "../types/time.type.js";

export type FindAvailableSlotsArgumentsType = {
    /** Intervals that are already taken. */
    busy: readonly IntervalInputType[];
    /** The window that may contain slots. */
    within: IntervalInputType;
    /** The exact length of every returned slot. */
    slotDuration: DurationType;
    /**
     * How far the start of the next slot moves.
     *
     * @defaultValue The value of `slotDuration`.
     */
    step?: DurationType;
    /** When set, a slot must lie inside this window on its calendar day. */
    dailyWindow?: TimeRangeType;
    /**
     * An IANA time zone name, `"UTC"`, or a fixed offset (`+05:30`,
     * `+0530`, or `+05`). A date-only `within` or `busy` value is midnight
     * in this zone.
     *
     * @defaultValue The system time zone, read on each call.
     */
    timeZone?: string;
};
