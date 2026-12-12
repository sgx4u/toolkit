import type { HolidayType } from "../types/holiday.type.js";
import { holidaysInYear, readHolidayRules } from "../utils/holiday.util.js";
import type { GetHolidaysInYearArgumentsType } from "./get-holidays-in-year.type.js";

/**
 * Expands holiday rules for one Gregorian year.
 *
 * Each holiday belongs to the year of its own date, and results are sorted
 * by the observed date. The observed date can fall in the year before or
 * after: New Year's Day 2022 on a Saturday is observed on 2021-12-31 and is
 * listed with 2022. A `"year-table"` rule with no entry for the year is
 * skipped. An `"intl-calendar"` rule can match twice when the calendar date
 * occurs twice in the Gregorian year.
 *
 * @returns `{ name, type, date, observedDate }` for each holiday, or `undefined` when `year` is not an integer.
 * @throws {@link TypeError} When `rules` is not an array or a rule has the wrong shape.
 * @throws {@link RangeError} When a rule is out of range.
 * @example
 * getHolidaysInYear({ year: 2026, rules: [{ name: "Christmas", date: { kind: "fixed", month: 12, day: 25 } }] }); // [{ name: "Christmas", type: "public", date: { year: 2026, month: 12, day: 25 }, observedDate: { year: 2026, month: 12, day: 25 } }]
 */
export function getHolidaysInYear({
    year,
    rules,
}: GetHolidaysInYearArgumentsType): HolidayType[] | undefined {
    readHolidayRules({ rules, functionName: "getHolidaysInYear" });
    if (typeof year !== "number" || !Number.isInteger(year)) return undefined;

    return holidaysInYear({ year, rules });
}
