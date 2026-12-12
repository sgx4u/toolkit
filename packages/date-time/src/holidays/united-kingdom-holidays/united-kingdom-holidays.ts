import type { ConfiguredHolidayType } from "../../types/configured-holiday.type.js";
import { configuredHolidaysInYear } from "../../utils/holiday.util.js";
import { unitedKingdomHolidayRules } from "../united-kingdom-holiday-rules/united-kingdom-holiday-rules.js";

/**
 * England and Wales bank holidays for one year, as `{ date, name }`.
 *
 * `date` is the observed weekday. A weekend holiday moves to the next
 * weekday, and moves again when that day is already a holiday.
 *
 * A holiday is listed with the year of its own date, so an observed day can fall in the neighbouring year.
 *
 * @returns The holidays, or `undefined` when `year` is not an integer.
 * @example
 * unitedKingdomHolidays(2026)?.find((holiday) => holiday.name === "Christmas Day");
 */
export function unitedKingdomHolidays(
    year: number,
): ConfiguredHolidayType[] | undefined {
    return configuredHolidaysInYear({ year, rules: unitedKingdomHolidayRules });
}
