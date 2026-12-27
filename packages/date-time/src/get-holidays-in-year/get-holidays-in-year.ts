import type { HolidayType } from "../types/holiday.type.js";
import { isDateRangeYear } from "../utils/gregorian.util.js";
import { holidaysInYear, readHolidayRules } from "../utils/holiday.util.js";
import type { GetHolidaysInYearArgumentsType } from "./get-holidays-in-year.type.js";

/**
 * Expands holiday rules for one Gregorian year.
 *
 * The weekend of an `observed` policy is Saturday and Sunday. Each holiday
 * belongs to the year its rule is read for, and results are sorted by the
 * observed date. A date can fall in the year before or after: New Year's Day
 * 2022 on a Saturday is observed on 2021-12-31 and is listed with 2022, and
 * the first Monday from 29 December 2026 is 2027-01-04 and is listed with
 * 2026. A `"year-table"` rule with no entry for the year is skipped. An
 * `"intl-calendar"` rule can match twice when the calendar date occurs twice
 * in the Gregorian year. A holiday that stays on its own date is placed before
 * substitutes, so a substitute day never takes a day a public or bank holiday
 * owns, also across the turn of a year, where the earlier year's substitute is
 * placed first. Substitute days are placed in the order of the rules, so list
 * Christmas before Boxing Day. Two holidays that stay on the same date both
 * keep it; only a substitute day moves on. Holidays on the same observed day
 * are ordered by name in code-unit order, the same in every locale. A fixed
 * rule for 29 February has no holiday in a year without it. Hebrew months
 * count from Tishri as 1, Adar I is 6 and only leap years have it, Adar and
 * Adar II are both 7, and Nisan is 8. A Chinese or Korean leap month matches
 * no rule. An `"intl-calendar"` rule skips the days outside the `Date` range,
 * and a year the engine's calendar data cannot format has no match for it. The
 * dates in the result are new objects. `"sunday-to-monday"` moves a Sunday
 * holiday to Monday and leaves a Saturday holiday on Saturday. A `year` that
 * is not an integer from -271821 to 275760, or rules that cannot be used,
 * gives `undefined`.
 *
 * @decision Only a `"public"` or `"bank"` holiday keeps a substitute day off its date, and an `"observance"` or `"optional"` one does not, because people work on those days and a substitute gives a day off.
 * @returns `{ name, type, date, observedDate }` for each holiday, or `undefined` when the call has no usable answer.
 * @example
 * getHolidaysInYear({
 *     year: 2026,
 *     rules: [{ name: "Christmas", date: { kind: "fixed", month: 12, day: 25 } }],
 * }); // [{ name: "Christmas", type: "public", date: { year: 2026, month: 12, day: 25 }, observedDate: { year: 2026, month: 12, day: 25 } }]
 * @example
 * getHolidaysInYear({
 *     year: 2026,
 *     rules: [
 *         { name: "Christmas", date: { kind: "fixed", month: 12, day: 25 } },
 *         { name: "New Year", date: { kind: "fixed", month: 1, day: 1 } },
 *     ],
 * })?.map((holiday) => holiday.name); // ["New Year", "Christmas"]
 * @example
 * getHolidaysInYear({
 *     year: 2026,
 *     rules: [{ name: "Good Friday", date: { kind: "easter-offset", days: -2 } }],
 * })?.[0]?.date; // { year: 2026, month: 4, day: 3 }
 * @see {@link getHoliday} Finds the holiday on one date.
 * @see {@link isHoliday} Reports whether a date is in a configured holiday list.
 * @see {@link getObservedDate} Moves a weekend holiday to its substitute day.
 * @see {@link getEasterSunday} Returns Easter Sunday as a Gregorian calendar date.
 */
export function getHolidaysInYear(
    getHolidaysInYearArguments: GetHolidaysInYearArgumentsType,
): HolidayType[] | undefined {
    const { year, rules } = getHolidaysInYearArguments;
    const checkedRules = readHolidayRules({ rules });
    if (checkedRules === undefined) return undefined;
    if (!isDateRangeYear(year)) return undefined;

    return holidaysInYear({ year, rules: checkedRules });
}
