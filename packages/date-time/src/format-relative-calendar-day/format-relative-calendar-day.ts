import { calendarBoundariesBetween } from "../utils/arithmetic.util.js";
import { isArgumentsObject } from "../utils/arguments.util.js";
import { cachedDateTimeFormat } from "../utils/date-time-format-cache.util.js";
import { readDateInput, readNowInput } from "../utils/date-input.util.js";
import { isUsableLocale } from "../utils/locale.util.js";
import { resolveTimeZone } from "../utils/time-zone.util.js";
import type { DateInputType } from "../types/date-input.type.js";
import type { FormatRelativeCalendarDayArgumentsType } from "./format-relative-calendar-day.type.js";

/**
 * Formats a date as a nearby day plus a time, then as a full date.
 *
 * The call takes the date itself or one arguments object. The same calendar
 * day is "Today at {time}". The previous and next days use the locale's
 * yesterday and tomorrow words. Days from 2 through 6 away use the weekday
 * name and the time. Anything further away uses a medium date and the time.
 * `timeStyle: "medium"` writes seconds. The word that joins the day and the
 * time is the one `Intl` uses in `locale` for a long date with a time, so
 * `"de"` gives "Gestern um 17:00". Names and dates use the Gregorian
 * calendar. On the New York spring-forward morning, `2024-03-10T06:30:00Z` is
 * `"Today at 1:30 AM"` and `2024-03-10T07:30:00Z` is `"Today at 3:30 AM"`. An
 * unusable zone or locale, or a date or `now` that is not usable gives
 * `undefined`.
 *
 * @example
 * formatRelativeCalendarDay({
 *     date: "2026-01-02T17:00:00Z",
 *     now: "2026-01-02T12:00:00Z",
 *     timeZone: "UTC",
 *     locale: "en",
 * }); // "Today at 5:00 PM"
 * formatRelativeCalendarDay({
 *     date: "2026-01-01T17:00:00Z",
 *     now: "2026-01-02T12:00:00Z",
 *     timeZone: "UTC",
 *     locale: "en",
 * }); // "Yesterday at 5:00 PM"
 * formatRelativeCalendarDay({
 *     date: "2026-01-06T17:00:00Z",
 *     now: "2026-01-02T12:00:00Z",
 *     timeZone: "UTC",
 *     locale: "en",
 * }); // "Tuesday at 5:00 PM"
 * formatRelativeCalendarDay({
 *     date: "2024-03-10T07:30:00Z",
 *     now: "2024-03-10T16:00:00Z",
 *     timeZone: "America/New_York",
 *     locale: "en-US",
 * }); // "Today at 3:30 AM"
 * @see {@link formatRelativeTime} Writes a relative unit such as `in 3 days`.
 * @see {@link getRelativeTimeParts} Returns the unit and the value.
 * @see {@link getRelativeDateGroup} Names the group a list puts a date under.
 */
export function formatRelativeCalendarDay(
    input: DateInputType | FormatRelativeCalendarDayArgumentsType,
): string | undefined {
    const {
        date,
        now,
        timeZone,
        locale,
        timeStyle = "short",
    }: FormatRelativeCalendarDayArgumentsType = isArgumentsObject(input)
        ? input
        : { date: input };
    if (!isUsableLocale(locale)) return undefined;

    const zone = resolveTimeZone({ timeZone });
    if (zone === undefined) return undefined;

    const instant = readDateInput({ value: date, timeZone: zone });
    if (instant === undefined) return undefined;

    const reference = readNowInput({ now, timeZone: zone });
    if (reference === undefined) return undefined;

    const dayDifference = calendarBoundariesBetween({
        laterEpoch: instant.getTime(),
        earlierEpoch: reference.getTime(),
        unit: "day",
        timeZone: zone,
        weekStartsOn: 1,
    });
    const write = (options: Intl.DateTimeFormatOptions): string => {
        const formatter = cachedDateTimeFormat({
            locale,
            options: { timeZone: zone, calendar: "gregory", ...options },
        }) as Intl.DateTimeFormat;

        return formatter.format(instant);
    };
    if (dayDifference >= -6 && dayDifference <= 6) {
        const withTime = write({ dateStyle: "long", timeStyle });
        const longDate = write({ dateStyle: "long" });
        const replacement =
            dayDifference >= -1 && dayDifference <= 1
                ? capitalize({
                      text: new Intl.RelativeTimeFormat(locale, {
                          numeric: "auto",
                      }).format(dayDifference, "day"),
                      locale,
                  })
                : write({ weekday: "long" });

        return withTime.replace(longDate, replacement);
    }

    return write({ dateStyle: "medium", timeStyle });
}

/** Capitalizes the first character of a word by the rules of its locale. */
function capitalize({
    text,
    locale,
}: {
    text: string;
    locale: string | readonly string[] | undefined;
}): string {
    const first = text.slice(0, 1).toLocaleUpperCase(locale);

    return `${first}${text.slice(1)}`;
}
