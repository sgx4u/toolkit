import {
    anniversaryDate,
    readLeapDayPolicy,
} from "../utils/anniversary.util.js";
import {
    dateFromInstant,
    readDateInput,
    readNowInput,
} from "../utils/date-input.util.js";
import { gregorianDayNumber } from "../utils/gregorian.util.js";
import { readDateParts, resolveTimeZone } from "../utils/time-zone.util.js";
import { startOfCivilDay } from "../utils/wall-time.util.js";
import type { GetNextAnniversaryArgumentsType } from "./get-next-anniversary.type.js";

/**
 * Returns the start of the next anniversary of a date.
 *
 * When today is the anniversary and `includeToday` is `true`, the result
 * is the start of today. A February 29 date uses the common-year policy.
 *
 * @returns A new `Date` at the start of the anniversary day, or `undefined` when `date` is not usable.
 * @throws {@link RangeError} When `timeZone` or leap-day policy options are invalid.
 * @example
 * getNextAnniversary({
 *   date: "2000-02-29",
 *   now: "2021-03-01T12:00:00Z",
 *   timeZone: "UTC",
 * })?.toISOString(); // "2021-03-01T00:00:00.000Z"
 */
export function getNextAnniversary({
    date,
    now,
    timeZone,
    leapDayBirthdayInCommonYears,
    includeToday = true,
}: GetNextAnniversaryArgumentsType): Date | undefined {
    const functionName = "getNextAnniversary";
    const zone = resolveTimeZone({ functionName, timeZone });
    const leapDayBirthday = readLeapDayPolicy({
        functionName,
        value: leapDayBirthdayInCommonYears,
    });
    const instant = readDateInput({
        functionName,
        value: date,
        timeZone: zone,
    });
    const reference = readNowInput({ functionName, now, timeZone: zone });
    if (instant === undefined || reference === undefined) return undefined;

    const birth = readDateParts({
        epochMilliseconds: instant.getTime(),
        timeZone: zone,
    });
    const today = readDateParts({
        epochMilliseconds: reference.getTime(),
        timeZone: zone,
    });
    const thisYear = anniversaryDate({
        birth,
        year: today.year,
        leapDayBirthday,
    });
    const daysUntil = gregorianDayNumber(thisYear) - gregorianDayNumber(today);
    const isUpcoming = daysUntil > 0 || (daysUntil === 0 && includeToday);
    const next = isUpcoming
        ? thisYear
        : anniversaryDate({ birth, year: today.year + 1, leapDayBirthday });

    return dateFromInstant(startOfCivilDay({ date: next, timeZone: zone }));
}
