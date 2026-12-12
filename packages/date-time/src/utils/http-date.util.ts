import {
    padTwoDigits as pad,
    shortMonthNames,
    shortWeekdayNames,
} from "./english-names.util.js";
import {
    isoWeekdayNumber,
    readUtcParts,
    utcEpochMilliseconds,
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
export function formatHttpDateText(
    epochMilliseconds: number,
): string | undefined {
    const parts = readUtcParts(epochMilliseconds);
    if (!(parts.year >= 0 && parts.year <= 9999)) return undefined;

    const weekday = shortWeekdayNames[isoWeekdayNumber(parts) - 1] as string;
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
export function parseHttpDateText({
    value,
    now,
}: {
    value: string;
    now: number;
}): number | undefined {
    const fixdate = fixdateExpression.exec(value)?.groups;
    if (fixdate !== undefined) {
        return buildHttpInstant({
            groups: fixdate,
            year: Number(fixdate.year),
        });
    }

    const rfc850 = rfc850Expression.exec(value)?.groups;
    if (rfc850 !== undefined) {
        return buildHttpInstant({
            groups: rfc850,
            year: expandTwoDigitYear({ year: Number(rfc850.year), now }),
        });
    }

    const asctime = asctimeExpression.exec(value)?.groups;
    if (asctime !== undefined) {
        return buildHttpInstant({
            groups: asctime,
            year: Number(asctime.year),
        });
    }

    return undefined;
}

/**
 * @param groups - Named date fields, matched by one of the expressions above.
 * @param year - The four-digit year.
 */
function buildHttpInstant({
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
    if (hour > 23 || minute > 59 || second > 59) return undefined;

    const instant = utcEpochMilliseconds({
        year,
        monthIndex: month - 1,
        day,
        hour,
        minute,
        second,
        millisecond: 0,
    });
    // A day the month does not have carries into another month and changes.
    if (readUtcParts(instant).day !== day) return undefined;

    const weekday =
        shortWeekdayNames[isoWeekdayNumber({ year, month, day }) - 1];
    if (groups.weekday?.slice(0, 3) !== weekday) return undefined;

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
    const currentYear = readUtcParts(now).year;
    let candidate = currentYear - (currentYear % 100) + year + 100;
    while (candidate - currentYear > 50) candidate -= 100;

    return candidate;
}
