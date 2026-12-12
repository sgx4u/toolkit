import type { DatePartsInputType } from "../types/time.type.js";
import type { DisambiguationType } from "../types/options.type.js";
import { padTwoDigits as pad } from "./english-names.util.js";
import { isRealGregorianDay, UTCEpochMilliseconds } from "./gregorian.util.js";
import { parseOffsetText } from "./offset-text.util.js";
import { instantFromWallTime, readDateParts } from "./time-zone.util.js";

/** A lenient ISO date-time, including an optional RFC 9557 zone suffix. */
export type LenientISODateTimeType = {
    year: number;
    month: number;
    day: number;
    hour: number;
    minute: number;
    second: number;
    millisecond: number;
    offsetMinutes?: number;
    timeZoneName?: string;
};

const yearPattern = "(?<year>\\d{4}|[+-]\\d{6})";

const calendarExpression = new RegExp(
    "^" + yearPattern + "-(?<month>\\d{2})-(?<day>\\d{2})$",
);

const lenientDateTimeExpression = new RegExp(
    "^" +
        yearPattern +
        "-(?<month>\\d{2})-(?<day>\\d{2})" +
        "[Tt](?<hour>\\d{2}):(?<minute>\\d{2})" +
        "(?::(?<second>\\d{2})(?:\\.(?<fraction>\\d+))?)?" +
        "(?<offset>[Zz]|[+-]\\d{2}(?::\\d{2}(?::\\d{2})?|\\d{2}(?:\\d{2})?))?" +
        "(?:\\[(?<zone>[^\\]]+)\\])?" +
        "$",
);

/**
 * Parses a `YYYY-MM-DD` string into a real calendar day.
 *
 * A year outside 0000 through 9999 is written with a sign and six digits,
 * such as `+012345` or `-000001`. `-000000` is not a year.
 *
 * @returns The calendar fields, or `undefined` when the day does not exist.
 */
export function parseCalendarText(
    value: string,
): { year: number; month: number; day: number } | undefined {
    const groups = calendarExpression.exec(value)?.groups;
    if (groups === undefined) return undefined;

    const year = readYear(groups.year as string);
    const month = Number(groups.month);
    const day = Number(groups.day);
    if (year === undefined || !isRealGregorianDay({ year, month, day })) {
        return undefined;
    }

    return { year, month, day };
}

/**
 * Parses an ISO date-time, allowing extra fractional digits and a zone suffix.
 *
 * Fractions longer than three digits are truncated to milliseconds. An
 * offset is `Z`, `±HH:mm`, `±HHmm`, or either with seconds. A missing
 * offset is allowed; the caller decides whether a default zone can fill
 * it. The calendar day must exist.
 *
 * @returns The fields, or `undefined` when the text does not match.
 */
export function parseLenientISODateTime(
    value: string,
): LenientISODateTimeType | undefined {
    const groups = lenientDateTimeExpression.exec(value)?.groups;
    if (groups === undefined) return undefined;

    const year = readYear(groups.year as string);
    const month = Number(groups.month);
    const day = Number(groups.day);
    const hour = Number(groups.hour);
    const minute = Number(groups.minute);
    const second = groups.second === undefined ? 0 : Number(groups.second);
    if (
        year === undefined ||
        !isRealGregorianDay({ year, month, day }) ||
        hour > 23 ||
        minute > 59 ||
        second > 59
    ) {
        return undefined;
    }

    const parsed: LenientISODateTimeType = {
        year,
        month,
        day,
        hour,
        minute,
        second,
        millisecond: truncateFraction(groups.fraction),
    };
    if (groups.offset !== undefined) {
        const offsetMinutes = parseOffsetText(groups.offset);
        if (offsetMinutes === undefined) return undefined;

        parsed.offsetMinutes = offsetMinutes;
    }

    if (groups.zone !== undefined) {
        parsed.timeZoneName = groups.zone;
    }

    return parsed;
}

/**
 * Writes a calendar date as `YYYY-MM-DD`.
 *
 * @param year - Full year. Years outside 0 through 9999 are written with a
 * sign and six digits, as ISO 8601 expanded years.
 * @param month - Month from 1 through 12.
 */
export function formatCalendarText({
    year,
    month,
    day,
}: {
    year: number;
    month: number;
    day: number;
}): string {
    return `${formatYear(year)}-${pad(month)}-${pad(day)}`;
}

/**
 * The instant for a wall-clock time, or `undefined` when it cannot be placed.
 *
 * A time that a zone skips or repeats under `"reject"`, and a time outside
 * the `Date` range, have no instant.
 */
export function instantFromWallTimeOrUndefined({
    functionName,
    parts,
    timeZone,
    disambiguation,
}: {
    functionName: string;
    parts: Required<DatePartsInputType>;
    timeZone: string;
    disambiguation: DisambiguationType;
}): number | undefined {
    try {
        const instant = instantFromWallTime({
            functionName,
            parts,
            timeZone,
            disambiguation,
        });
        return Number.isFinite(instant) && Math.abs(instant) <= 8.64e15
            ? instant
            : undefined;
    } catch {
        return undefined;
    }
}

/**
 * The instant named by a lenient ISO date-time.
 *
 * When an offset and a bracketed zone both exist and disagree, the result
 * is `undefined`. A missing offset uses `defaultTimeZone`, which the caller
 * has already checked.
 *
 * @param parsed - Fields from `parseLenientISODateTime`.
 * @param defaultTimeZone - Zone used when the text has no offset.
 * @param disambiguation - How a zone-only time resolves a gap or overlap.
 * @returns The instant, or `undefined` when the text cannot be placed.
 */
export function instantFromLenientISO({
    parsed,
    defaultTimeZone,
    disambiguation,
    functionName,
}: {
    functionName: string;
    parsed: LenientISODateTimeType;
    defaultTimeZone: string | undefined;
    disambiguation: DisambiguationType;
}): number | undefined {
    const wall = {
        year: parsed.year,
        month: parsed.month,
        day: parsed.day,
        hour: parsed.hour,
        minute: parsed.minute,
        second: parsed.second,
        millisecond: parsed.millisecond,
    };
    if (parsed.offsetMinutes !== undefined) {
        const instant =
            UTCEpochMilliseconds({
                year: parsed.year,
                monthIndex: parsed.month - 1,
                day: parsed.day,
                hour: parsed.hour,
                minute: parsed.minute,
                second: parsed.second,
                millisecond: parsed.millisecond,
            }) -
            parsed.offsetMinutes * 60_000;
        if (!Number.isFinite(instant) || Math.abs(instant) > 8.64e15) {
            return undefined;
        }

        if (parsed.timeZoneName !== undefined) {
            try {
                const zoneOffset = readDateParts({
                    epochMilliseconds: instant,
                    timeZone: parsed.timeZoneName,
                }).offsetMinutes;
                if (Math.abs(zoneOffset - parsed.offsetMinutes) > 0.001) {
                    return undefined;
                }
            } catch {
                return undefined;
            }
        }

        return instant;
    }

    const zone = parsed.timeZoneName ?? defaultTimeZone;
    if (zone === undefined) return undefined;

    return instantFromWallTimeOrUndefined({
        functionName,
        parts: wall,
        timeZone: zone,
        disambiguation,
    });
}

/** @returns The year, or `undefined` for `-000000`. */
function readYear(text: string): number | undefined {
    return text === "-000000" ? undefined : Number(text);
}

/**
 * @param fraction - Fractional second digits, possibly longer than three.
 * @returns Milliseconds, truncating extra digits.
 */
function truncateFraction(fraction: string | undefined): number {
    if (fraction === undefined) return 0;

    return Number(fraction.slice(0, 3).padEnd(3, "0"));
}

/**
 * @param year - Any year.
 * @returns Four digits from 0 through 9999, otherwise a sign and six digits.
 */
function formatYear(year: number): string {
    if (year >= 0 && year <= 9999) return String(year).padStart(4, "0");

    return `${year < 0 ? "-" : "+"}${String(Math.abs(year)).padStart(6, "0")}`;
}
