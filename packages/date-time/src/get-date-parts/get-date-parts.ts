import type { DatePartsType } from "../types/time.type.js";
import { isArgumentsObject } from "../utils/arguments.util.js";
import { readDateInput } from "../utils/date-input.util.js";
import { readDateParts, resolveTimeZone } from "../utils/time-zone.util.js";
import type { DateInputType } from "../types/date-input.type.js";
import type { GetDatePartsArgumentsType } from "./get-date-parts.type.js";

/**
 * Returns the wall-clock fields of an instant in a time zone.
 *
 * The call takes the date itself or one arguments object; an argument that
 * is an object other than a `Date` is the arguments object. Months are `1`
 * through `12`. `weekday` is the ISO number, Monday `1` through Sunday
 * `7`. `offsetMinutes` may include a fraction. A date-only string is
 * midnight in the zone. A value that is not a real date, or an unusable
 * `timeZone`, gives `undefined`. The input is not mutated.
 *
 * @returns The fields in that zone, or `undefined` when `date` is not usable.
 * @example
 * getDateParts({ date: "2024-06-15T16:00:00.000Z", timeZone: "America/New_York" })?.hour // 12
 * getDateParts({ date: "2024-06-15T16:00:00.000Z", timeZone: "Asia/Kolkata" })?.minute // 30
 * getDateParts({ date: "2024-06-15", timeZone: "UTC" })?.hour // 0
 * getDateParts({ date: "2024-06-15T16:00:00.000Z", timeZone: "Asia/Kolkata" })?.offsetMinutes // 330
 * @see {@link getTimeOfDay} Reads the clock fields of an instant.
 * @see {@link getUtcOffset} Reads the zone offset of an instant.
 * @see {@link getWallTimeStatus} Reports whether a wall time is unique, skipped, or repeated.
 * @see {@link createDate} Builds an instant from wall-clock fields.
 * @see {@link convertToTimeZone} Shows a time as wall-clock fields in another zone.
 * @see {@link createMonthCalendarGrid} Builds the weeks that cover one month, for a calendar UI.
 * @see {@link formatDate} Formats a date with Unicode CLDR field tokens.
 * @see {@link getDaysInMonth} Returns the number of days in a Gregorian month.
 * @see {@link isSameUnit} Reports whether two dates fall in the same unit in a time zone.
 * @see {@link setDateParts} Returns a date with some wall-clock fields replaced.
 * @see {@link toDate} Returns a new `Date` for `date`.
 * @see {@link toExcelSerialDate} Returns the spreadsheet serial number of a date.
 */
export function getDateParts(
    input: DateInputType | GetDatePartsArgumentsType,
): DatePartsType | undefined {
    const { date, timeZone }: GetDatePartsArgumentsType = isArgumentsObject(
        input,
    )
        ? input
        : { date: input };
    const zone = resolveTimeZone({ timeZone });
    if (zone === undefined) return undefined;

    const instant = readDateInput({
        value: date,
        timeZone: zone,
    });
    if (instant === undefined) return undefined;

    return readDateParts({
        epochMilliseconds: instant.getTime(),
        timeZone: zone,
    });
}
