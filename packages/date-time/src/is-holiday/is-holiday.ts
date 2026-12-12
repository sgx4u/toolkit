import { readDateInput } from "../utils/date-input.util.js";
import { gregorianDayNumber } from "../utils/gregorian.util.js";
import { readConfiguredHolidays } from "../utils/holiday.util.js";
import { readDateParts, resolveTimeZone } from "../utils/time-zone.util.js";
import type {
    IsHolidayArgumentsType,
    HolidayCheckType,
} from "./is-holiday.type.js";

/**
 * Reports whether a date is one of the given holidays.
 *
 * Matching uses the calendar day in `timeZone`. A date-only holiday string
 * is that day in the same zone. The first match wins. Every entry of
 * `holidays` is checked, whether or not it matches.
 *
 * @returns `false` when the day is not a holiday or `date` is not a real date. With `includeName: true`, `{ isHoliday, name? }`.
 * @throws {@link TypeError} When `holidays` is not an array, or an entry is not a date or `{ date, name? }`.
 * @throws {@link RangeError} When an entry's date is not a real date, or `timeZone` is not a usable zone.
 * @example
 * isHoliday({ date: "2026-01-26", holidays: [{ date: "2026-01-26", name: "Republic Day" }], timeZone: "Asia/Kolkata" }); // true
 */
export function isHoliday(
    isHolidayArguments: IsHolidayArgumentsType & { includeName: true },
): HolidayCheckType;
export function isHoliday(
    isHolidayArguments: IsHolidayArgumentsType & { includeName?: false },
): boolean;
export function isHoliday({
    date,
    holidays,
    timeZone,
    includeName,
}: IsHolidayArgumentsType): boolean | HolidayCheckType {
    const zone = resolveTimeZone({ functionName: "isHoliday", timeZone });
    const entries = readConfiguredHolidays({
        holidays,
        timeZone: zone,
        functionName: "isHoliday",
    });
    const instant = readDateInput({
        functionName: "isHoliday",
        value: date,
        timeZone: zone,
    });
    const day =
        instant === undefined
            ? undefined
            : gregorianDayNumber(
                  readDateParts({
                      epochMilliseconds: instant.getTime(),
                      timeZone: zone,
                  }),
              );
    const match = entries.find((entry) => entry.day === day);
    if (includeName !== true) return match !== undefined;
    if (match?.name === undefined) return { isHoliday: match !== undefined };

    return { isHoliday: true, name: match.name };
}
