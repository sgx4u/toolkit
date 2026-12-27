import type { TimeRangeType, WeekdayType } from "../types/time.type.js";
import { readTimeRange } from "../utils/business-config.util.js";
import { cachedDateTimeFormat } from "../utils/date-time-format-cache.util.js";
import { isUsableLocale } from "../utils/locale.util.js";
import { weekdayNames } from "../utils/weekday-names.util.js";
import type { FormatOpeningHoursArgumentsType } from "./format-opening-hours.type.js";

/**
 * Writes a weekly schedule as text such as `Mon–Fri 09:00–17:00, Sat closed`.
 *
 * Consecutive days with the same hours are grouped. Several periods in a day
 * are joined with a comma. A period whose end is not after its start is
 * overnight. A period from midnight to midnight is written as those two
 * times. Times are written in hours and minutes, without seconds. Day names
 * and clock times come from `Intl` for `locale`. `closedLabel` is required,
 * because `Intl` has no word for a closed day. `weekStartsOn` is the first
 * day of the week in the text. Closures of the schedule are calendar dates
 * and are not written. A schedule or locale that cannot be used gives
 * `undefined`.
 *
 * @example
 * formatOpeningHours({
 *     schedule: {
 *         hours: {
 *             1: [{ start: "09:00", end: "17:00" }],
 *             2: [{ start: "09:00", end: "17:00" }],
 *             3: [{ start: "09:00", end: "17:00" }],
 *             4: [{ start: "09:00", end: "17:00" }],
 *             5: [{ start: "09:00", end: "17:00" }],
 *             6: [{ start: "10:00", end: "14:00" }],
 *         },
 *     },
 *     closedLabel: "closed",
 *     locale: "en-US",
 *     hourCycle: "h23",
 * }) // "Mon–Fri 09:00–17:00, Sat 10:00–14:00, Sun closed"
 * @see {@link isOpenAt} Reports whether the same schedule is open at a date.
 * @see {@link getNextOpeningTime} Returns the next time the schedule opens.
 * @see {@link getWeekdayNames} Lists the locale's weekday names.
 * @see {@link formatTimeOfDay} Formats a time of day in a locale.
 */
export function formatOpeningHours(
    formatOpeningHoursArguments: FormatOpeningHoursArgumentsType,
): string | undefined {
    const {
        schedule,
        closedLabel,
        locale,
        hourCycle,
        width = "short",
        weekStartsOn = 1,
    } = formatOpeningHoursArguments;
    if (!isUsableLocale(locale)) return undefined;

    const dayNames = weekdayNames({ locale, width, weekStartsOn });
    if (dayNames === undefined) return undefined;

    const labels: string[] = [];
    for (let offset = 0; offset < 7; offset += 1) {
        const weekday = (((weekStartsOn - 1 + offset) % 7) + 1) as WeekdayType;
        const hours = schedule.hours[weekday];
        if (hours === undefined || hours.length === 0) {
            labels.push(closedLabel);
            continue;
        }

        const text = formatDayHours({
            hours,
            locale,
            hourCycle,
        });
        if (text === undefined) return undefined;

        labels.push(text);
    }

    const groups: string[] = [];
    let start = 0;
    while (start < 7) {
        let end = start;
        while (end + 1 < 7 && labels[end + 1] === labels[start]) {
            end += 1;
        }

        const days =
            start === end
                ? (dayNames[start] as string)
                : `${dayNames[start]}–${dayNames[end]}`;
        groups.push(`${days} ${labels[start]}`);
        start = end + 1;
    }

    return groups.join(", ");
}

/** Every window of one day, such as `09:00–12:00, 13:00–17:00`. */
function formatDayHours({
    hours,
    locale,
    hourCycle,
}: {
    hours: readonly TimeRangeType[];
    locale: string | readonly string[] | undefined;
    hourCycle: "h12" | "h23" | undefined;
}): string | undefined {
    const parts: string[] = [];
    for (const range of hours) {
        const parsed = readTimeRange({ range });
        if (parsed === undefined) return undefined;

        const start = formatClock({
            time: parsed.start,
            locale,
            hourCycle,
        });
        const end = formatClock({
            time: parsed.end,
            locale,
            hourCycle,
        });
        if (start === undefined || end === undefined) return undefined;

        parts.push(`${start}–${end}`);
    }

    return parts.join(", ");
}

/** A time of day in the locale. */
function formatClock({
    time,
    locale,
    hourCycle,
}: {
    time: { hour: number; minute: number; second: number; millisecond: number };
    locale: string | readonly string[] | undefined;
    hourCycle: "h12" | "h23" | undefined;
}): string | undefined {
    const formatter = cachedDateTimeFormat({
        locale,
        options: {
            timeZone: "UTC",
            hour: "numeric",
            minute: "2-digit",
            ...(hourCycle !== undefined ? { hourCycle } : {}),
        },
    });
    if (formatter === undefined) return undefined;

    return formatter.format(
        Date.UTC(2020, 0, 1, time.hour, time.minute, time.second),
    );
}
