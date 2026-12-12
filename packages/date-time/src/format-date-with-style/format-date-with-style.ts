import { readDateInput } from "../utils/date-input.util.js";
import { createStyledFormatter } from "../utils/locale.util.js";
import { resolveTimeZone } from "../utils/time-zone.util.js";
import type { FormatDateWithStyleArgumentsType } from "./format-date-with-style.type.js";

/**
 * Formats a date with `Intl` date and time styles.
 *
 * When neither style is set, `dateStyle` is `"medium"`. The calendar is
 * Gregorian unless `calendar` names another. `numberingSystem` and
 * `hourCycle` are passed through to `Intl`.
 *
 * @returns The localized text, or `undefined` when `date` is not usable.
 * @throws {@link TypeError} When an option has the wrong type.
 * @throws {@link RangeError} When the zone, the locale, a style, the calendar, the numbering system, or the hour cycle is unusable.
 * @example
 * formatDateWithStyle({
 *   date: "2026-11-26T00:00:00Z",
 *   timeZone: "UTC",
 *   locale: "en-US",
 * }); // "Nov 26, 2026"
 */
export function formatDateWithStyle({
    date,
    timeZone,
    locale,
    timeStyle,
    dateStyle,
    calendar,
    numberingSystem,
    hourCycle,
}: FormatDateWithStyleArgumentsType): string | undefined {
    const zone = resolveTimeZone({
        functionName: "formatDateWithStyle",
        timeZone,
    });
    const formatter = createStyledFormatter({
        functionName: "formatDateWithStyle",
        timeZone: zone,
        locale,
        timeStyle,
        dateStyle,
        calendar,
        numberingSystem,
        hourCycle,
    });
    const instant = readDateInput({
        functionName: "formatDateWithStyle",
        value: date,
        timeZone: zone,
    });
    if (instant === undefined) return undefined;

    return formatter.format(instant);
}
