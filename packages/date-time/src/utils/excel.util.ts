import type { CalendarDateType, TimeOfDayType } from "../types/time.type.js";
import { MILLISECONDS_PER_DAY } from "../constants/time.constant.js";
import {
    addGregorianDays,
    gregorianDayNumber,
    timeOfDayFromMilliseconds,
} from "./gregorian.util.js";

/** The calendar date and time of day named by a spreadsheet serial. */
export type ExcelDatePartsType = CalendarDateType & TimeOfDayType;

/**
 * Converts a calendar date and time of day to a spreadsheet serial.
 *
 * The 1900 system never returns 60. 1900-03-01 is 61. The 1904 system
 * uses 0 for 1904-01-01.
 *
 * @param dateSystem - `1900` or `1904`.
 * @returns The serial, including the time of day as a fraction.
 */
export function serialFromParts({
    parts,
    dateSystem,
}: {
    parts: ExcelDatePartsType;
    dateSystem: 1900 | 1904;
}): number {
    const days =
        gregorianDayNumber(parts) -
        gregorianDayNumber({ year: dateSystem, month: 1, day: 1 });
    if (dateSystem === 1904) return days + timeFraction(parts);

    const daysUntilMarch1900 = 59;

    return days + (days >= daysUntilMarch1900 ? 2 : 1) + timeFraction(parts);
}

/**
 * Converts a spreadsheet serial to a calendar date and time of day.
 *
 * Serial 60 in the 1900 system is the fictional 1900-02-29 and becomes
 * 1900-03-01. Serial 61 is also 1900-03-01.
 *
 * @param dateSystem - `1900` or `1904`.
 */
export function partsFromSerial({
    serial,
    dateSystem,
}: {
    serial: number;
    dateSystem: 1900 | 1904;
}): ExcelDatePartsType {
    const wholeDays = Math.floor(serial);
    const fraction = serial - wholeDays;
    const daysFromEpoch =
        dateSystem === 1904
            ? wholeDays
            : wholeDays > 60
              ? wholeDays - 2
              : wholeDays - 1;
    // A fraction within half a millisecond of midnight rounds to the next day.
    const milliseconds = Math.round(fraction * MILLISECONDS_PER_DAY);
    const isNextDay = milliseconds === MILLISECONDS_PER_DAY;

    return {
        ...addGregorianDays({
            year: dateSystem,
            month: 1,
            day: 1,
            dayCount: daysFromEpoch + (isNextDay ? 1 : 0),
        }),
        ...timeOfDayFromMilliseconds(isNextDay ? 0 : milliseconds),
    };
}

/** @returns The fraction of a 24-hour day. */
function timeFraction(parts: TimeOfDayType): number {
    return (
        ((parts.hour * 60 + parts.minute) * 60 +
            parts.second +
            parts.millisecond / 1_000) /
        86_400
    );
}
