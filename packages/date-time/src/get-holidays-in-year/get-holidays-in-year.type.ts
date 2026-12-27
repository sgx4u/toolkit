import type { HolidayRuleType } from "../types/holiday.type.js";

export type GetHolidaysInYearArgumentsType = {
    /** The Gregorian year. */
    year: number;
    /** The rules to expand. */
    rules: readonly HolidayRuleType[];
};
