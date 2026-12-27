import type { DateInputType } from "../types/date-input.type.js";
import type { IntervalInputType } from "../types/interval.type.js";
import type { TimeZoneOptionsType } from "../types/options.type.js";

/** How a proration factor measures the part of a period that has passed. */
export type ProrationByType = "time" | "day";

export type GetProrationFactorArgumentsType = TimeZoneOptionsType & {
    /**
     * The billing period, as `{ start, end }`. A period from
     * `getBillingPeriod` can be passed as it is.
     */
    period: IntervalInputType;
    /** The instant at which the used share is measured. */
    date: DateInputType;
    /**
     * `"time"` uses elapsed milliseconds. `"day"` uses whole calendar days
     * in `timeZone`.
     *
     * @defaultValue `"time"`
     */
    by?: ProrationByType;
};
