import {
    padTwoDigits as pad,
    shortMonthNames,
    shortWeekdayNames,
} from "./english-names.util.js";
import {
    ISOWeekdayNumber,
    readUTCParts,
    UTCEpochMilliseconds,
} from "./gregorian.util.js";
import { formatOffsetText, parseOffsetText } from "./offset-text.util.js";

const obsoleteOffsets: Readonly<Record<string, number>> = {
    UT: 0,
    GMT: 0,
    EST: -5 * 60,
    EDT: -4 * 60,
    CST: -6 * 60,
    CDT: -5 * 60,
    MST: -7 * 60,
    MDT: -6 * 60,
    PST: -8 * 60,
    PDT: -7 * 60,
};

const rfc2822Expression = new RegExp(
    "^(?:(?<weekday>Sun|Mon|Tue|Wed|Thu|Fri|Sat),\\s+)?" +
        "(?<day>\\d{1,2})\\s+" +
        "(?<month>Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\\s+" +
        "(?<year>\\d{2,4})\\s+" +
        "(?<hour>\\d{2}):(?<minute>\\d{2})(?::(?<second>\\d{2}))?\\s+" +
        "(?:(?<offset>[+-]\\d{4})|(?<zone>UT|GMT|EST|EDT|CST|CDT|MST|MDT|PST|PDT))" +
        "(?:\\s*\\([^()]*\\))*$",
    "i",
);

/**
 * Parses an RFC 2822 date.
 *
 * The weekday is optional, and when it is present it must name the day of
 * the date. Seconds are optional. The zone may be a numeric offset or one
 * of the obsolete names `UT`, `GMT`, `EST`, `EDT`, `CST`, `CDT`, `MST`,
 * `MDT`, `PST`, and `PDT`. Comments in parentheses after the zone are
 * ignored.
 *
 * @returns The instant, or `undefined` when the text does not match.
 */
export function parseRFC2822Text(value: string): number | undefined {
    const groups = rfc2822Expression.exec(value.trim())?.groups;
    if (groups === undefined) return undefined;

    const month =
        shortMonthNames.findIndex(
            (name) => name.toLowerCase() === groups.month?.toLowerCase(),
        ) + 1;
    const yearText = groups.year as string;
    const year =
        yearText.length === 2 ? expandYear(Number(yearText)) : Number(yearText);
    const day = Number(groups.day);
    const hour = Number(groups.hour);
    const minute = Number(groups.minute);
    const second = groups.second === undefined ? 0 : Number(groups.second);
    if (month < 1 || hour > 23 || minute > 59 || second > 59) return undefined;

    const offsetMinutes =
        groups.offset === undefined
            ? obsoleteOffsets[(groups.zone as string).toUpperCase()]
            : parseOffsetText(groups.offset);
    if (offsetMinutes === undefined) return undefined;

    const utc = UTCEpochMilliseconds({
        year,
        monthIndex: month - 1,
        day,
        hour,
        minute,
        second,
        millisecond: 0,
    });
    const check = readUTCParts(utc);
    if (check.year !== year || check.month !== month || check.day !== day) {
        return undefined;
    }

    if (
        groups.weekday !== undefined &&
        groups.weekday.toLowerCase() !==
            shortWeekdayNames[
                ISOWeekdayNumber({ year, month, day }) - 1
            ]?.toLowerCase()
    ) {
        return undefined;
    }

    return utc - offsetMinutes * 60_000;
}

/**
 * Formats an instant as an RFC 2822 date with a numeric offset.
 *
 * @param offsetMinutes - The zone offset in minutes, rounded to a whole minute.
 * @param month - The month from 1 through 12.
 * @returns The text, or `undefined` when the year is not four digits.
 */
export function formatRFC2822Text({
    weekday,
    day,
    month,
    year,
    hour,
    minute,
    second,
    offsetMinutes,
}: {
    weekday: string;
    day: number;
    month: number;
    year: number;
    hour: number;
    minute: number;
    second: number;
    offsetMinutes: number;
}): string | undefined {
    if (year < 0 || year > 9999) return undefined;

    const offset = formatOffsetText({
        offsetMinutes: Math.round(offsetMinutes),
        style: "basic",
        useZuluForZero: false,
    });

    return `${weekday}, ${pad(day)} ${shortMonthNames[month - 1] as string} ${String(year).padStart(4, "0")} ${pad(hour)}:${pad(minute)}:${pad(second)} ${offset}`;
}

/**
 * @param year - A two-digit year.
 * @returns 19xx when the year is 50 through 99, otherwise 20xx.
 */
function expandYear(year: number): number {
    return year >= 50 ? 1900 + year : 2000 + year;
}
