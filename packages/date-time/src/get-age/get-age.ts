import {
    completedYears,
    readLeapDayPolicy,
} from "../utils/anniversary.util.js";
import { readDateInput, readNowInput } from "../utils/date-input.util.js";
import { readDateParts, resolveTimeZone } from "../utils/time-zone.util.js";
import type { GetAgeArgumentsType } from "./get-age.type.js";

/**
 * Returns the number of completed years since a birth date.
 *
 * The count uses calendar days in the zone. A February 29 birthday is
 * reached on March 1 in a common year unless the option says February 28.
 *
 * @returns Completed years, or `undefined` when the inputs are not usable.
 * @throws {@link RangeError} When `leapDayBirthdayInCommonYears` is unknown, or `timeZone` is not usable.
 * @example
 * getAge({ birthDate: "2000-02-29", now: "2021-03-01T00:00:00Z", timeZone: "UTC" }); // 21
 */
export function getAge({
    birthDate,
    now,
    timeZone,
    leapDayBirthdayInCommonYears,
}: GetAgeArgumentsType): number | undefined {
    const functionName = "getAge";
    const zone = resolveTimeZone({ functionName, timeZone });
    const leapDayBirthday = readLeapDayPolicy({
        functionName,
        value: leapDayBirthdayInCommonYears,
    });
    const birth = readDateInput({
        functionName,
        value: birthDate,
        timeZone: zone,
    });
    const reference = readNowInput({ functionName, now, timeZone: zone });
    if (birth === undefined || reference === undefined) return undefined;
    if (birth.getTime() > reference.getTime()) return undefined;

    return completedYears({
        birth: readDateParts({
            epochMilliseconds: birth.getTime(),
            timeZone: zone,
        }),
        today: readDateParts({
            epochMilliseconds: reference.getTime(),
            timeZone: zone,
        }),
        leapDayBirthday,
    });
}
