import { readDateInput, resolveNow } from "../utils/date-input.util.js";
import { rangeError } from "../utils/error.util.js";
import { assertLocale } from "../utils/locale.util.js";
import { assertTimeZoneName } from "../utils/time-zone.util.js";
import type { FormatTimeZoneNameArgumentsType } from "./format-time-zone-name.type.js";

const styles = [
    "long",
    "short",
    "shortOffset",
    "longOffset",
    "shortGeneric",
    "longGeneric",
] as const;

/**
 * Returns the localized name of a time zone at an instant.
 *
 * @returns Text such as `India Standard Time` or `GMT+5:30`, or `undefined` when `at` is not usable.
 * @throws {@link RangeError} When the zone, the locale, or the style is invalid.
 * @example
 * formatTimeZoneName({
 *   timeZone: "Asia/Kolkata",
 *   locale: "en-US",
 *   style: "longOffset",
 *   at: "2026-01-01T00:00:00Z",
 * }); // "GMT+05:30"
 */
export function formatTimeZoneName({
    timeZone,
    locale,
    style = "long",
    at,
}: FormatTimeZoneNameArgumentsType): string | undefined {
    const zone = assertTimeZoneName({
        functionName: "formatTimeZoneName",
        timeZone,
        argumentName: "timeZone",
    });
    if (!(styles as readonly string[]).includes(style)) {
        throw rangeError({
            functionName: "formatTimeZoneName",
            argumentName: "style",
            requirement: "a time zone name style",
            value: style,
        });
    }

    assertLocale({ locale, functionName: "formatTimeZoneName" });
    const instant =
        at === undefined
            ? resolveNow()
            : readDateInput({
                  functionName: "formatTimeZoneName",
                  value: at,
                  timeZone: zone,
              });
    if (instant === undefined) return undefined;

    const part = new Intl.DateTimeFormat(locale, {
        timeZone: zone,
        timeZoneName: style,
    })
        .formatToParts(instant)
        .find(
            (item) => item.type === "timeZoneName",
        ) as Intl.DateTimeFormatPart;
    return part.value;
}
