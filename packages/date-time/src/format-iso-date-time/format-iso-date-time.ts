import { isArgumentsObject } from "../utils/arguments.util.js";
import { readDateInput } from "../utils/date-input.util.js";
import { padTwoDigits as pad } from "../utils/english-names.util.js";
import { formatCalendarText } from "../utils/iso.util.js";
import { formatOffsetText } from "../utils/offset-text.util.js";
import {
    parseFixedOffsetMinutes,
    readDateParts,
    resolveTimeZone,
} from "../utils/time-zone.util.js";
import type { DateInputType } from "../types/date-input.type.js";
import type { FormatIsoDateTimeArgumentsType } from "./format-iso-date-time.type.js";

/**
 * Formats an instant as an ISO date-time with a numeric offset.
 *
 * The call takes the date itself or one arguments object. The offset is `Z`
 * only when `timeZone` is `"UTC"`. Otherwise it is written as `±HH:mm`, or
 * `±HH:mm:ss` when the zone had an offset with seconds at that instant, as
 * many zones did before 1950, so the text always names the same instant. A
 * year outside 0 through 9999 is written as an ISO 8601 expanded year, such
 * as `+012345`. `includeTimeZoneName` appends `[zone]` for an IANA name only,
 * including `[UTC]`. On the New York spring-forward morning,
 * `2024-03-10T06:30:00.000Z` is still `01:30-05:00`. A date or zone that is
 * not usable gives `undefined`.
 *
 * @example
 * formatIsoDateTime({
 *     date: "2024-02-29T00:00:00.000Z",
 *     timeZone: "UTC",
 * }); // "2024-02-29T00:00:00.000Z"
 * formatIsoDateTime({
 *     date: "2026-11-25T22:00:00.000Z",
 *     timeZone: "Asia/Kolkata",
 *     precision: "minute",
 * }); // "2026-11-26T03:30+05:30"
 * formatIsoDateTime({
 *     date: "2024-02-28T18:30:00.000Z",
 *     timeZone: "Asia/Kolkata",
 * }); // "2024-02-29T00:00:00.000+05:30"
 * formatIsoDateTime({
 *     date: "2024-03-10T06:30:00.000Z",
 *     timeZone: "America/New_York",
 *     precision: "minute",
 * }); // "2024-03-10T01:30-05:00"
 * @see {@link formatIsoDate} Writes only the calendar date.
 * @see {@link parseIsoDateTime} Reads an ISO date-time.
 * @see {@link convertToTimeZone} Shows a time as wall-clock fields in another zone.
 */
export function formatIsoDateTime(
    input: DateInputType | FormatIsoDateTimeArgumentsType,
): string | undefined {
    const {
        date,
        timeZone,
        precision = "millisecond",
        includeTimeZoneName = false,
    }: FormatIsoDateTimeArgumentsType = isArgumentsObject(input)
        ? input
        : { date: input };

    const zone = resolveTimeZone({ timeZone });
    if (zone === undefined) return undefined;

    const resolved = readDateInput({ value: date, timeZone: zone });
    if (resolved === undefined) return undefined;

    const parts = readDateParts({
        epochMilliseconds: resolved.getTime(),
        timeZone: zone,
    });
    let text = `${formatCalendarText(parts)}T${pad(parts.hour)}:${pad(parts.minute)}`;
    if (precision !== "minute") {
        text += `:${pad(parts.second)}`;
    }

    if (precision === "millisecond") {
        text += `.${String(parts.millisecond).padStart(3, "0")}`;
    }

    text += formatOffsetText({
        offsetMinutes: parts.offsetMinutes,
        style: "extended",
        useZuluForZero: zone === "UTC",
    });
    if (includeTimeZoneName && parseFixedOffsetMinutes(zone) === undefined) {
        text += `[${zone}]`;
    }

    return text;
}
