import type { DisambiguationType } from "../types/options.type.js";
import { dateFromInstant, dateFromWrittenWallTime } from "./date-input.util.js";
import {
    datePattern,
    readDateTimeGroups,
    timePattern,
} from "./date-string.util.js";
import { padTwoDigits as pad } from "./english-names.util.js";
import { utcEpochMilliseconds } from "./gregorian.util.js";
import type { GregorianPartsType } from "./gregorian.util.js";
import { parseOffsetText } from "./offset-text.util.js";
import { readDateParts, readTimeZoneName } from "./time-zone.util.js";

/** A lenient ISO date-time, including an optional RFC 9557 zone suffix. */
type LenientIsoDateTimeType = GregorianPartsType & {
    offsetMinutes?: number;
    /** `true` when the offset is written `Z`, which gives UTC and no local offset. */
    isUtcDesignator?: boolean;
    timeZoneName?: string;
};

const lenientDateTimeExpression = /* @__PURE__ */ (() =>
    new RegExp(
        "^" +
            datePattern +
            timePattern +
            "(?<offset>[Zz]|[+-]\\d{2}(?::\\d{2}(?::\\d{2})?|\\d{2}(?:\\d{2})?))?" +
            "(?:\\[(?<zone>[^\\]]+)\\])?" +
            "$",
    ))();

/**
 * Parses an ISO date-time, allowing extra fractional digits and a zone suffix.
 *
 * Fractions longer than three digits are truncated to milliseconds. An
 * offset is `Z`, `±HH:mm`, `±HHmm`, or either with seconds. A missing
 * offset is allowed; the caller decides whether a default zone can fill
 * it. The calendar day must exist, and a bracketed zone, with or without
 * the RFC 9557 `!` flag, must be one the runtime can use.
 *
 * @returns The fields, or `undefined` when the text does not match.
 */
export function parseLenientIsoDateTime(
    value: string,
): LenientIsoDateTimeType | undefined {
    const groups = lenientDateTimeExpression.exec(value)?.groups;
    if (groups === undefined) return undefined;

    const parsed: LenientIsoDateTimeType | undefined =
        readDateTimeGroups(groups);
    if (parsed === undefined) return undefined;

    if (groups.offset !== undefined) {
        const offsetMinutes = parseOffsetText(groups.offset);
        if (offsetMinutes === undefined) return undefined;

        parsed.offsetMinutes = offsetMinutes;
        if (groups.offset.toUpperCase() === "Z") parsed.isUtcDesignator = true;
    }

    if (groups.zone !== undefined) {
        const timeZone = groups.zone.replace(/^!/, "");
        if (readTimeZoneName({ timeZone }) === undefined) return undefined;

        parsed.timeZoneName = timeZone;
    }

    return parsed;
}

/**
 * Writes a calendar date as `YYYY-MM-DD`.
 *
 * A year outside 0 through 9999 is written with a sign and six digits, as
 * ISO 8601 expanded years are.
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
 * The date named by a lenient ISO date-time.
 *
 * When a numeric offset and a bracketed zone both exist and disagree, the
 * result is `undefined`. `Z` agrees with every zone. A missing offset uses
 * `defaultTimeZone`, which the caller has already checked.
 *
 * @returns The date, or `undefined` when the text cannot be placed.
 */
export function dateFromLenientIso({
    parsed,
    defaultTimeZone,
    disambiguation,
}: {
    parsed: LenientIsoDateTimeType;
    defaultTimeZone: string | undefined;
    disambiguation: DisambiguationType;
}): Date | undefined {
    if (parsed.offsetMinutes !== undefined) {
        const instant =
            utcEpochMilliseconds(parsed) - parsed.offsetMinutes * 60_000;
        // RFC 9557: `Z` states no local offset, so any zone agrees with it.
        if (parsed.timeZoneName !== undefined && !parsed.isUtcDesignator) {
            const zoneOffset = readDateParts({
                epochMilliseconds: instant,
                timeZone: parsed.timeZoneName,
            }).offsetMinutes;
            if (Math.abs(zoneOffset - parsed.offsetMinutes) > 0.001) {
                return undefined;
            }
        }

        return dateFromInstant(instant);
    }

    const zone = parsed.timeZoneName ?? defaultTimeZone;
    if (zone === undefined) return undefined;

    return dateFromWrittenWallTime({
        parts: parsed,
        timeZone: zone,
        disambiguation,
    });
}

/**
 * @returns Four digits from 0 through 9999, otherwise a sign and six digits.
 */
function formatYear(year: number): string {
    if (year >= 0 && year <= 9999) return String(year).padStart(4, "0");

    return `${year < 0 ? "-" : "+"}${String(Math.abs(year)).padStart(6, "0")}`;
}
