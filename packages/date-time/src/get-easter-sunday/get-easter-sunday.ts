import type { CalendarDateType } from "../types/time.type.js";
import { isArgumentsObject } from "../utils/arguments.util.js";
import { easterSunday } from "../utils/easter.util.js";
import type { GetEasterSundayArgumentsType } from "./get-easter-sunday.type.js";

/**
 * Returns Easter Sunday as a Gregorian calendar date.
 *
 * The call takes the year itself or one arguments object. Western Easter uses
 * the Gregorian computus. Orthodox Easter uses the Julian computus converted
 * to a Gregorian date. The result is valid for years 1583 through 9999. A
 * non-integer year or a year outside that range gives `undefined`.
 *
 * @returns The month and day of Easter Sunday, or `undefined` when `year` is not in range.
 * @example
 * getEasterSunday(2026) // { year: 2026, month: 4, day: 5 }
 * getEasterSunday({ year: 2026, tradition: "orthodox" }) // { year: 2026, month: 4, day: 12 }
 * getEasterSunday({ year: 2024 }) // { year: 2024, month: 3, day: 31 }
 * @see {@link getObservedDate} Moves a holiday onto its observed weekday.
 * @see {@link getHoliday} Looks up a holiday on a date.
 * @see {@link getHolidaysInYear} Lists the holidays of a year.
 */
export function getEasterSunday(
    input: number | GetEasterSundayArgumentsType,
): CalendarDateType | undefined {
    const { year, tradition = "western" }: GetEasterSundayArgumentsType =
        isArgumentsObject(input) ? input : { year: input };

    if (!Number.isInteger(year)) return undefined;

    return easterSunday({ year, tradition });
}
