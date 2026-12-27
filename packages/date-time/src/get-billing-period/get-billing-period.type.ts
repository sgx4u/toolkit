import type { DateInputType } from "../types/date-input.type.js";
import type { DurationType } from "../types/duration.type.js";
import type { TimeZoneOptionsType } from "../types/options.type.js";

/** One half-open billing period of a subscription. */
export type BillingPeriodType = {
    /** The first instant of the period. */
    start: Date;
    /** The instant the next period starts. The period excludes it. */
    end: Date;
    /** `0` for the first period, then `1`, `2` and so on. */
    index: number;
};

export type GetBillingPeriodArgumentsType = TimeZoneOptionsType & {
    /** The instant the subscription starts. The first period begins here. */
    anchor: DateInputType;
    /** The instant whose period is returned. */
    date: DateInputType;
    /**
     * How long each period lasts, such as `{ months: 1 }` or `{ years: 1 }`.
     * Every boundary is counted from `anchor`, not from the boundary before
     * it.
     */
    every: DurationType;
};
