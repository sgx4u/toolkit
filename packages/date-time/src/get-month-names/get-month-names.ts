import { isUsableLocale } from "../utils/locale.util.js";
import { createMonthNamer } from "../utils/month-name.util.js";
import type { GetMonthNamesArgumentsType } from "./get-month-names.type.js";

/**
 * Returns the 12 month names, January first.
 *
 * The names come from `Intl` for a fixed UTC reference year, so the result
 * does not depend on the system zone. `context` chooses the standalone name
 * or the name used inside a date. A locale that writes only a number inside a
 * date, such as `ja` and `zh`, uses the standalone name. The names are
 * Gregorian whatever the locale's usual calendar. An unusable locale gives
 * `undefined`.
 *
 * @example
 * getMonthNames({ locale: "en-US" })?.[0]; // "January"
 * getMonthNames({ locale: "en-US", width: "short" })?.[0]; // "Jan"
 * getMonthNames({ locale: "de" })?.[0]; // "Januar"
 * getMonthNames({ locale: "en-US" })?.length; // 12
 * @see {@link getWeekdayNames} Lists the locale's weekday names.
 * @see {@link getLocaleDatePattern} Returns the locale's numeric date pattern.
 * @see {@link getQuarter} Returns the quarter of a date.
 */
export function getMonthNames(
    getMonthNamesArguments: GetMonthNamesArgumentsType = {},
): string[] | undefined {
    const {
        width = "long",
        context = "standalone",
        locale,
    } = getMonthNamesArguments;
    if (!isUsableLocale(locale)) return undefined;

    const monthName = createMonthNamer({
        locale,
        timeZone: "UTC",
        width,
        context,
    });
    if (monthName === undefined) return undefined;

    const names: string[] = [];
    for (let month = 0; month < 12; month += 1) {
        names.push(monthName(Date.UTC(2000, month, 15)));
    }

    return names;
}
