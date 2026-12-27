import { isArgumentsObject } from "../utils/arguments.util.js";
import { readNowInput } from "../utils/date-input.util.js";
import { cachedDateTimeFormat } from "../utils/date-time-format-cache.util.js";
import { isUsableLocale } from "../utils/locale.util.js";
import { readTimeZoneName } from "../utils/time-zone.util.js";
import type { FormatTimeZoneNameArgumentsType } from "./format-time-zone-name.type.js";

/**
 * Returns the localized name of a time zone at an instant.
 *
 * The call takes the zone itself or one arguments object. Names can change
 * with daylight saving, so `at` selects which name is read. When `at` is
 * omitted, the current time is used. A date-only `at` is midnight in the
 * named zone. The default style is the long name, such as `India Standard
 * Time`. An unknown zone, a locale the runtime rejects, or a value of `at`
 * that is not a real date gives `undefined`. The input is not mutated.
 *
 * @returns Text such as `India Standard Time` or `GMT+5:30`, or
 * `undefined` when the call cannot produce a name.
 * @example
 * formatTimeZoneName({
 *   timeZone: "Asia/Kolkata",
 *   locale: "en-US",
 *   at: "2026-01-01T00:00:00Z",
 * }); // "India Standard Time"
 * formatTimeZoneName({
 *   timeZone: "Asia/Kolkata",
 *   locale: "en-US",
 *   style: "longOffset",
 *   at: "2026-01-01T00:00:00Z",
 * }); // "GMT+05:30"
 * formatTimeZoneName({
 *   timeZone: "America/New_York",
 *   locale: "en-US",
 *   at: "2026-01-15T17:00:00Z",
 * }); // "Eastern Standard Time"
 * @see {@link formatUtcOffset} Writes the offset in minutes as text.
 * @see {@link getUtcOffset} Returns the offset in minutes.
 */
export function formatTimeZoneName(
    input: string | FormatTimeZoneNameArgumentsType,
): string | undefined {
    const {
        timeZone,
        locale,
        style = "long",
        at,
    }: FormatTimeZoneNameArgumentsType = isArgumentsObject(input)
        ? input
        : { timeZone: input };

    const zone = readTimeZoneName({ timeZone });
    if (zone === undefined) return undefined;
    if (!isUsableLocale(locale)) return undefined;

    const instant = readNowInput({ now: at, timeZone: zone });
    if (instant === undefined) return undefined;

    const formatter = cachedDateTimeFormat({
        locale,
        options: { timeZone: zone, timeZoneName: style },
    });
    if (formatter === undefined) return undefined;

    return formatter
        .formatToParts(instant)
        .find((item) => item.type === "timeZoneName")?.value;
}
