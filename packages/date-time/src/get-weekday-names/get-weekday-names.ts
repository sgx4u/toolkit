import { isUsableLocale } from "../utils/locale.util.js";
import { weekdayNames } from "../utils/weekday-names.util.js";
import type { GetWeekdayNamesArgumentsType } from "./get-weekday-names.type.js";

/**
 * Returns the 7 weekday names, starting on `weekStartsOn`.
 *
 * The names come from `Intl` for a fixed UTC week, so the result does not
 * depend on the system zone. Monday 3 January 2000 is the reference Monday.
 * An unusable locale gives `undefined`.
 *
 * @example
 * getWeekdayNames({ locale: "en-US" })?.[0]; // "Monday"
 * getWeekdayNames({ locale: "en-US", width: "short" })?.[0]; // "Mon"
 * getWeekdayNames({ locale: "en-US", weekStartsOn: 7 })?.[0]; // "Sunday"
 * @see {@link getMonthNames} Lists the locale's month names.
 * @see {@link getNextWeekday} Finds the next date that falls on a weekday.
 */
export function getWeekdayNames(
    getWeekdayNamesArguments: GetWeekdayNamesArgumentsType = {},
): string[] | undefined {
    const {
        width = "long",
        locale,
        weekStartsOn = 1,
    } = getWeekdayNamesArguments;

    if (!isUsableLocale(locale)) return undefined;

    return weekdayNames({ locale, width, weekStartsOn });
}
