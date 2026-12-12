import { assertInteger, assertIntegerInRange } from "../utils/assert.util.js";
import {
    daysInGregorianMonth,
    ISOWeekdayNumber,
} from "../utils/gregorian.util.js";
import { rangeError } from "../utils/error.util.js";
import { resolveTimeZone } from "../utils/time-zone.util.js";
import type { GetNthWeekdayOfMonthArgumentsType } from "./get-nth-weekday-of-month.type.js";
import { dateFromInstant } from "../utils/date-input.util.js";
import { startOfCivilDay } from "../utils/wall-time.util.js";

/**
 * Returns the start of the nth weekday in a month.
 *
 * `occurrence` `1` is the first and `-1` is the last. The result is
 * `undefined` when that occurrence does not exist, such as a fifth Monday
 * in a short month.
 *
 * @throws {@link TypeError} When a number argument is not a number.
 * @throws {@link RangeError} When `month`, `weekday`, or `occurrence` is out of range, or `timeZone` is not usable.
 * @example
 * getNthWeekdayOfMonth({
 *   year: 2026,
 *   month: 11,
 *   weekday: 4,
 *   occurrence: 4,
 *   timeZone: "UTC",
 * })?.toISOString(); // "2026-11-26T00:00:00.000Z"
 */
export function getNthWeekdayOfMonth({
    year,
    month,
    weekday,
    occurrence,
    timeZone,
}: GetNthWeekdayOfMonthArgumentsType): Date | undefined {
    const zone = resolveTimeZone({
        functionName: "getNthWeekdayOfMonth",
        timeZone,
    });
    const yearNumber = assertInteger({
        functionName: "getNthWeekdayOfMonth",
        value: year,
        argumentName: "year",
    });
    const monthNumber = assertIntegerInRange({
        functionName: "getNthWeekdayOfMonth",
        value: month,
        argumentName: "month",
        minimum: 1,
        maximum: 12,
    });
    const weekdayNumber = assertIntegerInRange({
        functionName: "getNthWeekdayOfMonth",
        value: weekday,
        argumentName: "weekday",
        minimum: 1,
        maximum: 7,
    });
    const occurrenceNumber = assertInteger({
        functionName: "getNthWeekdayOfMonth",
        value: occurrence,
        argumentName: "occurrence",
    });
    if (
        occurrenceNumber === 0 ||
        occurrenceNumber > 5 ||
        occurrenceNumber < -5
    ) {
        throw rangeError({
            functionName: "getNthWeekdayOfMonth",
            argumentName: "occurrence",
            requirement: "an integer from 1 to 5 or -5 to -1",
            value: occurrenceNumber,
        });
    }

    const firstWeekday = ISOWeekdayNumber({
        year: yearNumber,
        month: monthNumber,
        day: 1,
    });
    const daysUntilFirst = (weekdayNumber - firstWeekday + 7) % 7;
    const firstMatchingDay = 1 + daysUntilFirst;
    const length = daysInGregorianMonth({
        year: yearNumber,
        month: monthNumber,
    });
    const lastIndex = Math.floor((length - firstMatchingDay) / 7);
    const indexFromStart =
        occurrenceNumber > 0
            ? occurrenceNumber - 1
            : lastIndex + occurrenceNumber + 1;
    const day = firstMatchingDay + indexFromStart * 7;
    if (indexFromStart < 0 || day > length) return undefined;

    return dateFromInstant(
        startOfCivilDay({
            date: { year: yearNumber, month: monthNumber, day },
            timeZone: zone,
        }),
    );
}
