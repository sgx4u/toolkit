import type { HolidayRuleType } from "../types/holiday.type.js";
import type { DateInputType } from "../types/date-input.type.js";
import type { TimeZoneOptionsType } from "../types/options.type.js";

export type GetHolidayArgumentsType = TimeZoneOptionsType & {
    /** The date to test. */
    date: DateInputType;
    /** The holiday rules. */
    rules: readonly HolidayRuleType[];
    /**
     * Match the observed substitute day. When false, only the original date
     * matches.
     *
     * @defaultValue `true`
     */
    matchObservedDate?: boolean;
};
