import { rangeError } from "../utils/error.util.js";
import { assertLocale } from "../utils/locale.util.js";
import { resolveWeekStartsOn } from "../utils/time-zone.util.js";
import type { GetWeekdayNamesArgumentsType } from "./get-weekday-names.type.js";

/**
 * Returns the 7 weekday names, starting on `weekStartsOn`.
 *
 * The names come from `Intl` for a fixed UTC week, so the result does not
 * depend on the system zone. Monday 3 January 2000 is the reference Monday.
 *
 * @throws {@link RangeError} When `width`, `weekStartsOn`, or `locale` is invalid.
 * @example
 * getWeekdayNames({ locale: "en-US" })[0]; // "Monday"
 */
export function getWeekdayNames(
    getWeekdayNamesArguments: GetWeekdayNamesArgumentsType = {},
): string[] {
    const width = getWeekdayNamesArguments.width ?? "long";
    if (width !== "long" && width !== "short" && width !== "narrow") {
        throw rangeError({
            functionName: "getWeekdayNames",
            argumentName: "width",
            requirement: `"long", "short", or "narrow"`,
            value: width,
        });
    }

    const weekStartsOn = resolveWeekStartsOn({
        weekStartsOn: getWeekdayNamesArguments.weekStartsOn,
        functionName: "getWeekdayNames",
    });
    assertLocale({
        locale: getWeekdayNamesArguments.locale,
        functionName: "getWeekdayNames",
    });
    const formatter = new Intl.DateTimeFormat(getWeekdayNamesArguments.locale, {
        weekday: width,
        calendar: "gregory",
        timeZone: "UTC",
    });
    const names: string[] = [];
    for (let offset = 0; offset < 7; offset += 1) {
        const day = 3 + ((weekStartsOn - 1 + offset) % 7);
        names.push(formatter.format(new Date(Date.UTC(2000, 0, day))));
    }

    return names;
}
