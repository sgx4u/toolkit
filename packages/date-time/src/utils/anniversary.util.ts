import type { LeapDayBirthdayType } from "../get-age/get-age.type.js";
import type { CalendarDateType } from "../types/time.type.js";
import { rangeError } from "./error.util.js";
import { gregorianDayNumber, isGregorianLeapYear } from "./gregorian.util.js";

/**
 * @returns `"march-1"` when the option is omitted.
 * @throws {@link RangeError} When the value is not one of the two policies.
 */
export function readLeapDayPolicy({
    value,
    functionName,
}: {
    value: LeapDayBirthdayType | undefined;
    functionName: string;
}): LeapDayBirthdayType {
    if (value === undefined) return "march-1";
    if (value !== "march-1" && value !== "february-28") {
        throw rangeError({
            functionName,
            argumentName: "leapDayBirthdayInCommonYears",
            requirement: `"march-1" or "february-28"`,
            value,
        });
    }

    return value;
}

/**
 * Birthdays reached from `birth` to `today`.
 *
 * @param today - A calendar date that is not before `birth`.
 */
export function completedYears({
    birth,
    today,
    leapDayBirthday,
}: {
    birth: CalendarDateType;
    today: CalendarDateType;
    leapDayBirthday: LeapDayBirthdayType;
}): number {
    const anniversary = anniversaryDate({
        birth,
        year: today.year,
        leapDayBirthday,
    });
    const isReached =
        gregorianDayNumber(today) >= gregorianDayNumber(anniversary);

    return today.year - birth.year - (isReached ? 0 : 1);
}

/**
 * The anniversary calendar date in `year`.
 *
 * A February 29 birthday falls on March 1 in a common year unless the
 * policy says February 28.
 */
export function anniversaryDate({
    birth,
    year,
    leapDayBirthday,
}: {
    birth: CalendarDateType;
    year: number;
    leapDayBirthday: LeapDayBirthdayType;
}): CalendarDateType {
    if (birth.month === 2 && birth.day === 29 && !isGregorianLeapYear(year)) {
        if (leapDayBirthday === "february-28") {
            return { year, month: 2, day: 28 };
        }

        return { year, month: 3, day: 1 };
    }

    return { year, month: birth.month, day: birth.day };
}
