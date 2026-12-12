import type { DurationType } from "../types/duration.type.js";
import type { CalendarDateType } from "../types/time.type.js";
import {
    anniversaryDate,
    completedYears,
    readLeapDayPolicy,
} from "../utils/anniversary.util.js";
import { readDateInput, readNowInput } from "../utils/date-input.util.js";
import {
    addGregorianMonths,
    gregorianDayNumber,
} from "../utils/gregorian.util.js";
import { readDateParts, resolveTimeZone } from "../utils/time-zone.util.js";
import type { GetAgeArgumentsType } from "../get-age/get-age.type.js";

/**
 * Returns an age as years, months, and days.
 *
 * The fields are the calendar distance from the birth date to `now` in
 * the zone. Months are counted from the birth day itself, so a birthday on
 * the 31st stays on the last day of every shorter month. A February 29
 * birthday follows the same common-year rule as `getAge`.
 *
 * @returns Years, months, and days, or `undefined` when the inputs are not usable.
 * @throws {@link RangeError} When `leapDayBirthdayInCommonYears` is unknown, or `timeZone` is not usable.
 * @example
 * getAgeAsDuration({ birthDate: "2020-01-31", now: "2021-03-01T00:00:00Z", timeZone: "UTC" }); // { years: 1, months: 1, days: 1 }
 */
export function getAgeAsDuration({
    birthDate,
    now,
    timeZone,
    leapDayBirthdayInCommonYears,
}: GetAgeArgumentsType): DurationType | undefined {
    const functionName = "getAgeAsDuration";
    const zone = resolveTimeZone({ functionName, timeZone });
    const leapDayBirthday = readLeapDayPolicy({
        functionName,
        value: leapDayBirthdayInCommonYears,
    });
    const birthInstant = readDateInput({
        functionName,
        value: birthDate,
        timeZone: zone,
    });
    const reference = readNowInput({ functionName, now, timeZone: zone });
    if (birthInstant === undefined || reference === undefined) {
        return undefined;
    }
    if (birthInstant.getTime() > reference.getTime()) return undefined;

    const birth = readDateParts({
        epochMilliseconds: birthInstant.getTime(),
        timeZone: zone,
    });
    const today = readDateParts({
        epochMilliseconds: reference.getTime(),
        timeZone: zone,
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
 * Whole months from the last birthday to `today`, and the day the last one was reached.
 *
 * @param birthday - The last birthday reached, after the leap-day rule.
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
            functionName: "getAgeAsDuration",
            year: birth.year,
            month: birth.month,
            day: birth.day,
            monthCount: years * 12 + months,
            overflow: "constrain",
        });
        if (gregorianDayNumber(reachedOn) <= todayNumber) {
            return { months, reachedOn };
        }
    }

    return { months: 0, reachedOn: birthday };
}
