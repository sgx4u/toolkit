import { anniversaryDate } from "../utils/anniversary.util.js";
import { isArgumentsObject } from "../utils/arguments.util.js";
import {
    dateFromInstant,
    readDateInput,
    readNowInput,
} from "../utils/date-input.util.js";
import { gregorianDayNumber } from "../utils/gregorian.util.js";
import { readDateParts, resolveTimeZone } from "../utils/time-zone.util.js";
import { startOfExistingCivilDay } from "../utils/wall-time.util.js";
import type { DateInputType } from "../types/date-input.type.js";
import type { GetNextAnniversaryArgumentsType } from "./get-next-anniversary.type.js";

/**
 * Returns the start of the next anniversary of a date.
 *
 * The call takes the date itself or one arguments object. When today is the
 * anniversary and `includeToday` is `true`, the result is the start of today.
 * `false` moves to the following year. A February 29 date uses
 * `leapDayBirthdayInCommonYears`. The result is the start of that calendar
 * day in `timeZone`. When `now` is omitted, the current instant is read on
 * this call. A date or `now` that is not a real date, a time zone the runtime
 * cannot use, or an anniversary outside the range of `Date` gives
 * `undefined`. The input is not mutated, and the result is a new `Date`. A
 * day the zone skipped whole, such as 2011-12-30 in `Pacific/Apia`, had no
 * anniversary that year, so the result is the one a year later.
 *
 * @decision A `date` later than today gives its first anniversary, a year after it, and not the same day in the current year, because an anniversary never comes before its event.
 * @example
 * getNextAnniversary({ date: "2000-02-29", now: "2021-03-01T12:00:00Z", timeZone: "UTC" })?.toISOString() // "2021-03-01T00:00:00.000Z"
 * getNextAnniversary({ date: "2000-02-29", now: "2021-03-01T12:00:00Z", timeZone: "UTC", includeToday: false })?.toISOString() // "2022-03-01T00:00:00.000Z"
 * getNextAnniversary({ date: "2000-06-15", now: "2026-06-16T00:00:00Z", timeZone: "UTC" })?.toISOString() // "2027-06-15T00:00:00.000Z"
 * getNextAnniversary({ date: "2030-05-05", now: "2026-01-01T00:00:00Z", timeZone: "UTC" })?.toISOString() // "2031-05-05T00:00:00.000Z"
 * @see {@link getAge} Returns completed years since a birth date.
 * @see {@link getAgeAsDuration} Returns an age as years, months, and days.
 * @see {@link isLeapYear} Reports whether a year has a February 29.
 */
export function getNextAnniversary(
    input: DateInputType | GetNextAnniversaryArgumentsType,
): Date | undefined {
    const {
        date,
        now,
        timeZone: timeZoneOption,
        leapDayBirthdayInCommonYears: leapDayBirthday = "march-1",
        includeToday = true,
    }: GetNextAnniversaryArgumentsType = isArgumentsObject(input)
        ? input
        : { date: input };

    const timeZone = resolveTimeZone({ timeZone: timeZoneOption });
    if (timeZone === undefined) return undefined;

    const instant = readDateInput({ value: date, timeZone });
    const reference = readNowInput({ now, timeZone });
    if (instant === undefined || reference === undefined) return undefined;

    const birth = readDateParts({
        epochMilliseconds: instant.getTime(),
        timeZone,
    });
    const today = readDateParts({
        epochMilliseconds: reference.getTime(),
        timeZone,
    });
    const thisYear = anniversaryDate({
        birth,
        year: today.year,
        leapDayBirthday,
    });
    const daysUntil = gregorianDayNumber(thisYear) - gregorianDayNumber(today);
    const isUpcoming = daysUntil > 0 || (daysUntil === 0 && includeToday);
    const nextYear = isUpcoming ? today.year : today.year + 1;
    const isFutureDate = gregorianDayNumber(birth) > gregorianDayNumber(today);
    const firstYear = isFutureDate ? birth.year + 1 : nextYear;

    // A zone that skipped the day whole had no anniversary that year, so the
    // one a year later is the next.
    for (const year of [firstYear, firstYear + 1]) {
        const start = startOfExistingCivilDay({
            date: anniversaryDate({ birth, year, leapDayBirthday }),
            timeZone,
        });
        if (start !== undefined) return dateFromInstant(start);
    }

    return undefined;
}
