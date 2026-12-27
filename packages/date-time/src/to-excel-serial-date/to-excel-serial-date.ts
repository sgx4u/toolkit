import { isArgumentsObject } from "../utils/arguments.util.js";
import { readDateInput } from "../utils/date-input.util.js";
import { serialFromParts } from "../utils/excel.util.js";
import { readDateParts, resolveTimeZone } from "../utils/time-zone.util.js";
import type { DateInputType } from "../types/date-input.type.js";
import type { ToExcelSerialDateArgumentsType } from "./to-excel-serial-date.type.js";

/**
 * Returns the spreadsheet serial number of a date.
 *
 * The call takes the date itself or one arguments object. The integer is the
 * calendar day in `timeZone` and the fraction is the time of day. The 1900
 * system never returns 60 and returns 61 for 1900-03-01. A date before the
 * epoch gives `undefined`: 1900-01-01 for the 1900 system, and 1904-01-01 for
 * the 1904 system. Daylight saving changes the local day and the fraction.
 * `2024-01-15T05:00:00Z` is midnight in `America/New_York` and serial
 * `45306`. On the 2024 spring-forward, `2024-03-10T06:30:00Z` is 1:30 local
 * and serial `45361.0625`, while `2024-03-10T07:30:00Z` is 3:30 local because
 * 2:00 does not exist. An unusable zone, or a date that is not usable gives
 * `undefined`.
 *
 * @example
 * toExcelSerialDate({
 *     date: "1900-01-01T00:00:00Z",
 *     timeZone: "UTC",
 * }); // 1
 * toExcelSerialDate({
 *     date: "1900-01-01T12:00:00Z",
 *     timeZone: "UTC",
 * }); // 1.5
 * toExcelSerialDate({
 *     date: "1900-03-01T00:00:00Z",
 *     timeZone: "UTC",
 * }); // 61
 * toExcelSerialDate({
 *     date: "1904-01-01T00:00:00Z",
 *     timeZone: "UTC",
 *     dateSystem: 1904,
 * }); // 0
 * @see {@link fromExcelSerialDate} Returns the date named by a serial number.
 * @see {@link getDateParts} Reads the wall-clock fields the serial uses.
 */
export function toExcelSerialDate(
    input: DateInputType | ToExcelSerialDateArgumentsType,
): number | undefined {
    const {
        date,
        timeZone,
        dateSystem = 1900,
    }: ToExcelSerialDateArgumentsType = isArgumentsObject(input)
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
    const serial = serialFromParts({ parts, dateSystem });
    const firstSerial = dateSystem === 1900 ? 1 : 0;

    return serial < firstSerial ? undefined : serial;
}
