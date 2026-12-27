import type { ObservancePolicyType } from "../types/holiday.type.js";
import type { CalendarDateType, WeekdayType } from "../types/time.type.js";

export type GetObservedDateArgumentsType = {
    /** The holiday's calendar date. */
    date: CalendarDateType;
    /** How a weekend holiday moves. */
    policy: ObservancePolicyType;
    /**
     * ISO weekdays that are open. Non-working days count as the weekend.
     *
     * @defaultValue `[1, 2, 3, 4, 5]`
     */
    workingDays?: readonly WeekdayType[];
};
