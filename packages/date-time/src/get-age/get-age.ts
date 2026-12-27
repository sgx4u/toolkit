import { completedYears } from "../utils/anniversary.util.js";
import { isArgumentsObject } from "../utils/arguments.util.js";
import { readDateInput, readNowInput } from "../utils/date-input.util.js";
import { readDateParts, resolveTimeZone } from "../utils/time-zone.util.js";
import type { DateInputType } from "../types/date-input.type.js";
import type { GetAgeArgumentsType } from "./get-age.type.js";

/**
 * Returns the number of completed years since a birth date.
 *
 * The call takes the birth date itself or one arguments object. The count
 * uses calendar days in `timeZone`. A birthday is reached on the calendar day
 * of the anniversary, not at the clock time of birth. A February 29 birthday
 * is reached on March 1 in a common year unless the option says February 28.
 * When `now` is omitted, the current instant is read on this call. A birth
 * date or `now` that is not a real date, a birth after `now`, or a time zone
 * the runtime cannot use gives `undefined`. The input is not mutated.
 *
 * @example
 * getAge({ birthDate: "2000-02-29", now: "2021-03-01T00:00:00Z", timeZone: "UTC" }) // 21
 * getAge({ birthDate: "2000-02-29", now: "2021-02-28T00:00:00Z", timeZone: "UTC", leapDayBirthdayInCommonYears: "february-28" }) // 21
 * getAge({ birthDate: "2000-06-15", now: "2026-06-14T00:00:00Z", timeZone: "UTC" }) // 25
 * getAge({ birthDate: "2000-06-15", now: "2026-06-15T00:00:00Z", timeZone: "UTC" }) // 26
 * @see {@link getAgeAsDuration} Returns an age as years, months, and days.
 * @see {@link getNextAnniversary} Returns the start of the next anniversary.
 * @see {@link isLeapYear} Reports whether a year has a February 29.
 */
export function getAge(
    input: DateInputType | GetAgeArgumentsType,
): number | undefined {
    const {
        birthDate,
        now,
        timeZone: timeZoneOption,
        leapDayBirthdayInCommonYears: leapDayBirthday = "march-1",
    }: GetAgeArgumentsType = isArgumentsObject(input)
        ? input
        : { birthDate: input };
    const timeZone = resolveTimeZone({ timeZone: timeZoneOption });
    if (timeZone === undefined) return undefined;

    const birth = readDateInput({ value: birthDate, timeZone });
    const reference = readNowInput({ now, timeZone });
    if (birth === undefined || reference === undefined) return undefined;
    if (birth.getTime() > reference.getTime()) return undefined;

    return completedYears({
        birth: readDateParts({
            epochMilliseconds: birth.getTime(),
            timeZone,
        }),
        today: readDateParts({
            epochMilliseconds: reference.getTime(),
            timeZone,
        }),
        leapDayBirthday,
    });
}
