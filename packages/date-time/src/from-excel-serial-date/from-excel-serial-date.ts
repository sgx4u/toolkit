import { partsFromSerial } from "../utils/excel.util.js";
import { resolveTimeZone } from "../utils/time-zone.util.js";
import { isArgumentsObject } from "../utils/arguments.util.js";
import type { FromExcelSerialDateArgumentsType } from "./from-excel-serial-date.type.js";
import { dateFromWallTime } from "../utils/date-input.util.js";

/**
 * Returns the date named by a spreadsheet serial number.
 *
 * The call takes the serial itself or one arguments object. In the 1900
 * system, serial 1 is 1900-01-01 and both 60 and 61 are 1900-03-01. The
 * fraction is the time of day in `timeZone`. A serial below the epoch for the
 * chosen date system, a non-finite `serial`, or an unusable zone gives
 * `undefined`. A time of day the zone skipped moves forward by the gap, so a
 * serial for a day the zone skipped whole, such as 2011-12-30 in
 * `Pacific/Apia`, gives the day after it; a repeated time keeps the earlier
 * instant.
 *
 * @decision A serial for a day the zone skipped whole moves forward to the day after and is not `undefined`, because a serial is a number and not a written date.
 * @example
 * fromExcelSerialDate({ serial: 1, timeZone: "UTC" })?.toISOString(); // "1900-01-01T00:00:00.000Z"
 * fromExcelSerialDate({ serial: 61, timeZone: "UTC" })?.toISOString(); // "1900-03-01T00:00:00.000Z"
 * fromExcelSerialDate({
 *     serial: 0,
 *     timeZone: "UTC",
 *     dateSystem: 1904,
 * })?.toISOString(); // "1904-01-01T00:00:00.000Z"
 * @see {@link toExcelSerialDate} Writes the serial for a date.
 */
export function fromExcelSerialDate(
    input: number | FromExcelSerialDateArgumentsType,
): Date | undefined {
    const {
        serial,
        timeZone,
        dateSystem = 1900,
    }: FromExcelSerialDateArgumentsType = isArgumentsObject(input)
        ? input
        : { serial: input };
    const zone = resolveTimeZone({ timeZone });
    if (zone === undefined) return undefined;
    if (!Number.isFinite(serial)) return undefined;
    if (dateSystem === 1900 && serial < 1) return undefined;
    if (dateSystem === 1904 && serial < 0) return undefined;

    const parts = partsFromSerial({ serial, dateSystem });

    return dateFromWallTime({
        parts,
        timeZone: zone,
        disambiguation: "compatible",
    });
}
