import type { CalendarDateType, TimeOfDayType } from "../types/time.type.js";
import { MILLISECONDS_PER_DAY } from "../constants/time.constant.js";
import { addGregorianDays, UTCEpochMilliseconds } from "./gregorian.util.js";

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
    const fraction = timeFraction(parts);
    if (dateSystem === 1904) {
        return daysBetween({ year: 1904, month: 1, day: 1, parts }) + fraction;
    }

    const days = daysBetween({ year: 1900, month: 1, day: 1, parts });
    const onOrAfterMarch =
        parts.year > 1900 ||
        (parts.year === 1900 &&
            (parts.month > 3 || (parts.month === 3 && parts.day >= 1)));

    return days + (onOrAfterMarch ? 2 : 1) + fraction;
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
    const epochYear = dateSystem === 1904 ? 1904 : 1900;
    const calendar = addGregorianDays({
        year: epochYear,
        month: 1,
        day: 1,
        dayCount: daysFromEpoch,
    });
    let milliseconds = Math.round(fraction * MILLISECONDS_PER_DAY);
    let dated = calendar;
    if (milliseconds === MILLISECONDS_PER_DAY) {
        dated = addGregorianDays({
            year: calendar.year,
            month: calendar.month,
            day: calendar.day,
            dayCount: 1,
        });
        milliseconds = 0;
    }

    const hour = Math.floor(milliseconds / 3_600_000);
    const minute = Math.floor((milliseconds % 3_600_000) / 60_000);
    const second = Math.floor((milliseconds % 60_000) / 1_000);
    const millisecond = milliseconds % 1_000;

    return { ...dated, hour, minute, second, millisecond };
}

function daysBetween({
    year,
    month,
    day,
    parts,
}: {
    year: number;
    month: number;
    day: number;
    parts: CalendarDateType;
}): number {
    const start = UTCEpochMilliseconds({
        year,
        monthIndex: month - 1,
        day,
        hour: 0,
        minute: 0,
        second: 0,
        millisecond: 0,
    });
    const current = UTCEpochMilliseconds({
        year: parts.year,
        monthIndex: parts.month - 1,
        day: parts.day,
        hour: 0,
        minute: 0,
        second: 0,
        millisecond: 0,
    });

    return Math.round((current - start) / MILLISECONDS_PER_DAY);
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
