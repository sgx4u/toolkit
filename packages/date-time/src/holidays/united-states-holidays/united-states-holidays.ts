import type { ConfiguredHolidayType } from "../../types/configured-holiday.type.js";
import { configuredHolidaysInYear } from "../../utils/holiday.util.js";
import { unitedStatesHolidayRules } from "../united-states-holiday-rules/united-states-holiday-rules.js";

/**
 * United States federal holidays for one year, as `{ date, name }`.
 *
 * `date` is the observed weekday from 5 U.S.C. § 6103: Saturday moves to
 * Friday and Sunday moves to Monday.
 *
 * A holiday is listed with the year of its own date, so an observed day can fall in the neighbouring year.
 *
 * @returns The holidays, or `undefined` when `year` is not an integer.
 * @example
 * unitedStatesHolidays(2026)?.find((holiday) => holiday.name === "Independence Day");
 * // { date: "2026-07-03", name: "Independence Day" }
 */
export function unitedStatesHolidays(
    year: number,
): ConfiguredHolidayType[] | undefined {
    return configuredHolidaysInYear({ year, rules: unitedStatesHolidayRules });
}
