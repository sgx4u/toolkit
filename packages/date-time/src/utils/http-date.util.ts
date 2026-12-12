import { readUTCParts, UTCEpochMilliseconds } from "./gregorian.util.js";

const shortWeekdays = [
    "Sun",
    "Mon",
    "Tue",
    "Wed",
    "Thu",
    "Fri",
    "Sat",
] as const;
const longWeekdays = [
    "Sunday",
    "Monday",
    "Tuesday",
    "Wednesday",
    "Thursday",
    "Friday",
    "Saturday",
] as const;
const shortMonths = [
    "Jan",
    "Feb",
    "Mar",
    "Apr",
    "May",
    "Jun",
    "Jul",
    "Aug",
    "Sep",
    "Oct",
    "Nov",
    "Dec",
] as const;

const fixdateExpression =
    /^(?<weekday>Sun|Mon|Tue|Wed|Thu|Fri|Sat), (?<day>\d{2}) (?<month>Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec) (?<year>\d{4}) (?<hour>\d{2}):(?<minute>\d{2}):(?<second>\d{2}) GMT$/;

const rfc850Expression =
    /^(?<weekday>Sunday|Monday|Tuesday|Wednesday|Thursday|Friday|Saturday), (?<day>\d{2})-(?<month>Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)-(?<year>\d{2}) (?<hour>\d{2}):(?<minute>\d{2}):(?<second>\d{2}) GMT$/;

const asctimeExpression =
    /^(?<weekday>Sun|Mon|Tue|Wed|Thu|Fri|Sat) (?<month>Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec) (?<day>[\d ]\d) (?<hour>\d{2}):(?<minute>\d{2}):(?<second>\d{2}) (?<year>\d{4})$/;

/** Formats an instant as an IMF-fixdate in GMT. */
export function formatHTTPDateText(epochMilliseconds: number): string {
    const parts = readUTCParts(epochMilliseconds);
    const weekday = shortWeekdays[
        new Date(epochMilliseconds).getUTCDay()
    ] as string;
    const month = shortMonths[parts.month - 1] as string;

    return `${weekday}, ${pad(parts.day)} ${month} ${padYear(parts.year)} ${pad(parts.hour)}:${pad(parts.minute)}:${pad(parts.second)} GMT`;
}

/**
 * Parses an HTTP date in IMF-fixdate, RFC 850, or asctime form.
 *
 * A two-digit year from 00 through 49 is 20xx unless that year is more
 * than 50 years after the current year, in which case it is 19xx. Years
 * 50 through 99 are 19xx.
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
        return buildHTTPInstant(fixdate);
    }

    const rfc850 = rfc850Expression.exec(value)?.groups;
    if (rfc850 !== undefined) {
        const year = expandTwoDigitYear({ year: Number(rfc850.year), now });
        return buildHTTPInstant({ ...rfc850, year: String(year) });
    }

    const asctime = asctimeExpression.exec(value)?.groups;
    if (asctime !== undefined) {
        return buildHTTPInstant(asctime);
    }

    return undefined;
}

/** @param groups - The named date fields. `year` has four digits. */
function buildHTTPInstant(
    groups: Record<string, string | undefined>,
): number | undefined {
    const year = Number(groups.year);
    const month =
        shortMonths.indexOf(groups.month as (typeof shortMonths)[number]) + 1;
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

    const weekday = new Date(instant).getUTCDay();
    const shortName = shortWeekdays[weekday];
    const longName = longWeekdays[weekday];
    if (groups.weekday !== shortName && groups.weekday !== longName) {
        return undefined;
    }

    return instant;
}

/**
 * @param year - A year from 0 through 99.
 * @returns A four-digit year.
 */
function expandTwoDigitYear({
    year,
    now,
}: {
    year: number;
    now: number;
}): number {
    if (year >= 50) return 1900 + year;

    const candidate = 2000 + year;
    const currentYear = readUTCParts(now).year;
    if (candidate - currentYear > 50) return 1900 + year;

    return candidate;
}

/**
 * @param value - A number from 0 through 59.
 * @returns Two digits.
 */
function pad(value: number): string {
    return String(value).padStart(2, "0");
}

/** @returns Four digits. */
function padYear(year: number): string {
    return String(year).padStart(4, "0");
}
