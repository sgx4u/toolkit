import type { DurationType } from "../types/duration.type.js";
import type { CalendarDateType } from "../types/time.type.js";
import { anniversaryDate, completedYears } from "../utils/anniversary.util.js";
import { isArgumentsObject } from "../utils/arguments.util.js";
import { readDateInput, readNowInput } from "../utils/date-input.util.js";
import {
    addGregorianMonths,
    gregorianDayNumber,
} from "../utils/gregorian.util.js";
import { readDateParts, resolveTimeZone } from "../utils/time-zone.util.js";
import type { DateInputType } from "../types/date-input.type.js";
import type { GetAgeAsDurationArgumentsType } from "./get-age-as-duration.type.js";

/**
 * Returns an age as years, months, and days.
 *
 * The call takes the birth date itself or one arguments object. The fields
 * are the calendar distance from the birth date to `now` in `timeZone`.
 * Months are counted from the birth day itself, so a birthday on the 31st
 * stays on the last day of every shorter month. A February 29 birthday
 * follows the same common-year rule as `getAge`. A February 29 birthday
 * reached on March 1 counts its days from March 1, so `2000-02-29` to
 * `2021-03-14` is `{ years: 21, days: 13 }`. Zero fields are omitted, and a
 * birth earlier on the calendar day of `now` is `{}`. When `now` is omitted, the
 * current instant is read on this call. A birth date or `now` that is not a
 * real date, a birth after `now`, or a time zone the runtime cannot use gives
 * `undefined`. The input is not mutated.
 *
 * @returns Years, months, and days, or `undefined` when the inputs are not usable.
 * @example
 * getAgeAsDuration({ birthDate: "2020-01-31", now: "2021-03-01T00:00:00Z", timeZone: "UTC" }) // { years: 1, months: 1, days: 1 }
 * getAgeAsDuration({ birthDate: "2020-01-31", now: "2020-01-31T12:00:00Z", timeZone: "UTC" }) // {}
 * getAgeAsDuration({ birthDate: "2000-02-29", now: "2021-02-28T00:00:00Z", timeZone: "UTC", leapDayBirthdayInCommonYears: "february-28" }) // { years: 21 }
 * @see {@link getAge} Returns completed years since a birth date.
 * @see {@link getNextAnniversary} Returns the start of the next anniversary.
 * @see {@link negateDuration} Reverses the sign of a duration.
 */
export function getAgeAsDuration(
    input: DateInputType | GetAgeAsDurationArgumentsType,
): DurationType | undefined {
    const {
        birthDate,
        now,
        timeZone: timeZoneOption,
        leapDayBirthdayInCommonYears: leapDayBirthday = "march-1",
    }: GetAgeAsDurationArgumentsType = isArgumentsObject(input)
        ? input
        : { birthDate: input };
    const timeZone = resolveTimeZone({ timeZone: timeZoneOption });
    if (timeZone === undefined) return undefined;

    const birthInstant = readDateInput({ value: birthDate, timeZone });
    const reference = readNowInput({ now, timeZone });
    if (birthInstant === undefined || reference === undefined) {
        return undefined;
    }
    if (birthInstant.getTime() > reference.getTime()) return undefined;

    const birth = readDateParts({
        epochMilliseconds: birthInstant.getTime(),
        timeZone,
    });
    const today = readDateParts({
        epochMilliseconds: reference.getTime(),
        timeZone,
    });
    const years = completedYears({ birth, today, leapDayBirthday });
    const { months, reachedOn } = monthsSinceBirthday({
        birth,
        today,
        years,
        birthday: anniversaryDate({
            birth,
            year: birth.year + years,
            leapDayBirthday,
        }),
    });
    const days = gregorianDayNumber(today) - gregorianDayNumber(reachedOn);

    return {
        ...(years !== 0 && { years }),
        ...(months !== 0 && { months }),
        ...(days !== 0 && { days }),
    };
}

/**
 * Whole months from the last birthday to `today`, and the day the last one
 * was reached.
 *
 * @returns The months and the day they were reached.
 */
function monthsSinceBirthday({
    birth,
    today,
    years,
    birthday,
}: {
    birth: CalendarDateType;
    today: CalendarDateType;
    years: number;
    birthday: CalendarDateType;
}): { months: number; reachedOn: CalendarDateType } {
    const todayNumber = gregorianDayNumber(today);
    for (let months = 11; months > 0; months -= 1) {
        const reachedOn = addGregorianMonths({
            ...birth,
            monthCount: years * 12 + months,
            overflow: "constrain",
        });
        if (gregorianDayNumber(reachedOn) <= todayNumber) {
            return { months, reachedOn };
        }
    }

    return { months: 0, reachedOn: birthday };
}
