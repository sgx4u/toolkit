import {
    longWeekdayNames,
    padTwoDigits as pad,
    shortMonthNames,
    shortWeekdayNames,
} from "./english-names.util.js";
import {
    ISOWeekdayNumber,
    readUTCParts,
    UTCEpochMilliseconds,
} from "./gregorian.util.js";

const fixdateExpression =
    /^(?<weekday>Sun|Mon|Tue|Wed|Thu|Fri|Sat), (?<day>\d{2}) (?<month>Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec) (?<year>\d{4}) (?<hour>\d{2}):(?<minute>\d{2}):(?<second>\d{2}) GMT$/;

const rfc850Expression =
    /^(?<weekday>Sunday|Monday|Tuesday|Wednesday|Thursday|Friday|Saturday), (?<day>\d{2})-(?<month>Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)-(?<year>\d{2}) (?<hour>\d{2}):(?<minute>\d{2}):(?<second>\d{2}) GMT$/;

const asctimeExpression =
    /^(?<weekday>Sun|Mon|Tue|Wed|Thu|Fri|Sat) (?<month>Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec) (?<day>[\d ]\d) (?<hour>\d{2}):(?<minute>\d{2}):(?<second>\d{2}) (?<year>\d{4})$/;

/**
 * Formats an instant as an IMF-fixdate in GMT.
 *
 * @returns The text, or `undefined` when the year is not four digits.
 */
export function formatHTTPDateText(
    epochMilliseconds: number,
): string | undefined {
    const parts = readUTCParts(epochMilliseconds);
    if (!(parts.year >= 0 && parts.year <= 9999)) return undefined;

    const weekday = shortWeekdayNames[ISOWeekdayNumber(parts) - 1] as string;
    const month = shortMonthNames[parts.month - 1] as string;

    return `${weekday}, ${pad(parts.day)} ${month} ${String(parts.year).padStart(4, "0")} ${pad(parts.hour)}:${pad(parts.minute)}:${pad(parts.second)} GMT`;
}

/**
 * Parses an HTTP date in IMF-fixdate, RFC 850, or asctime form.
 *
 * A two-digit RFC 850 year is the latest year with those last two digits
 * that is not more than 50 years after the current year, as RFC 9110
 * requires.
 *
 * @returns The instant, or `undefined` when the text does not match.
 */
export function parseHTTPDateText({
    value,
    now,
}: {
    value: string;
    now: number;
}): number | undefined {
    const fixdate = fixdateExpression.exec(value)?.groups;
    if (fixdate !== undefined) {
        return buildHTTPInstant({
            groups: fixdate,
            year: Number(fixdate.year),
        });
    }

    const rfc850 = rfc850Expression.exec(value)?.groups;
    if (rfc850 !== undefined) {
        return buildHTTPInstant({
            groups: rfc850,
            year: expandTwoDigitYear({ year: Number(rfc850.year), now }),
        });
    }

    const asctime = asctimeExpression.exec(value)?.groups;
    if (asctime !== undefined) {
        return buildHTTPInstant({
            groups: { ...asctime, day: asctime.day?.trim() },
            year: Number(asctime.year),
        });
    }

    return undefined;
}

/**
 * @param groups - Named date fields.
 * @param year - The four-digit year.
 */
function buildHTTPInstant({
    groups,
    year,
}: {
    groups: Record<string, string | undefined>;
    year: number;
}): number | undefined {
    const month = shortMonthNames.indexOf(groups.month as string) + 1;
    const day = Number(groups.day);
    const hour = Number(groups.hour);
    const minute = Number(groups.minute);
    const second = Number(groups.second);
    if (
        month < 1 ||
        hour > 23 ||
        minute > 59 ||
        second > 59 ||
        !Number.isInteger(day)
    ) {
        return undefined;
    }

    const instant = UTCEpochMilliseconds({
        year,
        monthIndex: month - 1,
        day,
        hour,
        minute,
        second,
        millisecond: 0,
    });
    const parts = readUTCParts(instant);
    if (parts.year !== year || parts.month !== month || parts.day !== day) {
        return undefined;
    }

    const weekdayIndex = ISOWeekdayNumber({ year, month, day }) - 1;
    if (
        groups.weekday !== shortWeekdayNames[weekdayIndex] &&
        groups.weekday !== longWeekdayNames[weekdayIndex]
    ) {
        return undefined;
    }

    return instant;
}

/**
 * @param year - A year from 0 through 99.
 * @returns The latest year with those last two digits that is not more
 * than 50 years after the current year.
 */
function expandTwoDigitYear({
    year,
    now,
}: {
    year: number;
    now: number;
}): number {
    const currentYear = readUTCParts(now).year;
    let candidate =
        currentYear - (((currentYear % 100) + 100) % 100) + year + 100;
    while (candidate - currentYear > 50) candidate -= 100;

    return candidate;
}
