import { calendarBoundariesBetween } from "../utils/arithmetic.util.js";
import { readDateInput, resolveNow } from "../utils/date-input.util.js";
import { rangeError } from "../utils/error.util.js";
import { assertLocale } from "../utils/locale.util.js";
import { resolveTimeZone } from "../utils/time-zone.util.js";
import type { FormatRelativeCalendarDayArgumentsType } from "./format-relative-calendar-day.type.js";

/**
 * Formats a date as a nearby day plus a time, then as a full date.
 *
 * The same day is "Today at {time}". The previous and next days use the
 * locale's yesterday and tomorrow words. The six days around today use the
 * weekday name and the time. Anything further away uses a medium date and
 * the time. The word that joins the day and the time is the one `Intl`
 * uses in `locale` for a long date with a time, so `"de"` gives
 * "Gestern um 17:00".
 *
 * @returns The localized text, or `undefined` when `date` or `now` is not usable.
 * @throws {@link RangeError} When `timeStyle`, `timeZone`, or `locale` is invalid.
 * @example
 * formatRelativeCalendarDay({
 *   date: "2026-01-01T17:00:00Z",
 *   now: "2026-01-02T12:00:00Z",
 *   timeZone: "UTC",
 *   locale: "en",
 * }); // "Yesterday at 5:00 PM"
 */
export function formatRelativeCalendarDay({
    date,
    now,
    timeZone,
    locale,
    timeStyle = "short",
}: FormatRelativeCalendarDayArgumentsType): string | undefined {
    if (timeStyle !== "short" && timeStyle !== "medium") {
        throw rangeError({
            functionName: "formatRelativeCalendarDay",
            argumentName: "timeStyle",
            requirement: `"short" or "medium"`,
            value: timeStyle,
        });
    }

    assertLocale({ locale, functionName: "formatRelativeCalendarDay" });
    const zone = resolveTimeZone({
        functionName: "formatRelativeCalendarDay",
        timeZone,
    });
    const instant = readDateInput({
        functionName: "formatRelativeCalendarDay",
        value: date,
        timeZone: zone,
    });
    if (instant === undefined) return undefined;

    const reference =
        now === undefined
            ? resolveNow()
            : readDateInput({
                  functionName: "formatRelativeCalendarDay",
                  value: now,
                  timeZone: zone,
              });
    if (reference === undefined) return undefined;

    const dayDifference = calendarBoundariesBetween({
        functionName: "formatRelativeCalendarDay",
        laterEpoch: instant.getTime(),
        earlierEpoch: reference.getTime(),
        unit: "day",
        timeZone: zone,
        weekStartsOn: 1,
    });
    if (dayDifference >= -6 && dayDifference <= 6) {
        const withTime = new Intl.DateTimeFormat(locale, {
            timeZone: zone,
            calendar: "gregory",
            dateStyle: "long",
            timeStyle,
        }).format(instant);
        const longDate = new Intl.DateTimeFormat(locale, {
            timeZone: zone,
            calendar: "gregory",
            dateStyle: "long",
        }).format(instant);
        const replacement =
            dayDifference >= -1 && dayDifference <= 1
                ? capitalize(
                      new Intl.RelativeTimeFormat(locale, {
                          numeric: "auto",
                      }).format(dayDifference, "day"),
                  )
                : new Intl.DateTimeFormat(locale, {
                      timeZone: zone,
                      calendar: "gregory",
                      weekday: "long",
                  }).format(instant);

        return withTime.replace(longDate, replacement);
    }

    return new Intl.DateTimeFormat(locale, {
        timeZone: zone,
        calendar: "gregory",
        dateStyle: "medium",
        timeStyle,
    }).format(instant);
}

function capitalize(text: string): string {
    const first = text.slice(0, 1).toLocaleUpperCase();
    return `${first}${text.slice(1)}`;
}
