import type { HolidayType } from "../types/holiday.type.js";
import { readDateInput } from "../utils/date-input.util.js";
import {
    holidayOnDate,
    holidaysInYear,
    readHolidayRules,
} from "../utils/holiday.util.js";
import { readDateParts, resolveTimeZone } from "../utils/time-zone.util.js";
import type { CreateHolidayPredicateArgumentsType } from "./create-holiday-predicate.type.js";

/**
 * Builds a holiday predicate that caches each year the first time it is asked.
 *
 * The predicate reads the calendar day in `timeZone`, for your own checks.
 * A business calendar takes a list of holidays, not a predicate: build the
 * list with `getHolidaysInYear` or a country's holidays for the years you
 * need. The observed day of a holiday can fall in the neighbouring year,
 * so 2021-12-31 matches New Year's Day 2022 when that falls on a Saturday.
 *
 * @returns A function that returns `false` for a value that is not a real date.
 * @throws {@link TypeError} When `rules` is not an array or a rule has the wrong shape.
 * @throws {@link RangeError} When a rule is out of range, or `timeZone` is unusable.
 * @example
 * const isIndianHoliday = createHolidayPredicate({
 *   rules: [{ name: "Republic Day", date: { kind: "fixed", month: 1, day: 26 } }],
 *   timeZone: "Asia/Kolkata",
 * });
 * isIndianHoliday(new Date("2026-01-25T18:30:00Z")); // true
 */
export function createHolidayPredicate({
    rules,
    timeZone,
    matchObservedDate,
}: CreateHolidayPredicateArgumentsType): (date: Date) => boolean {
    readHolidayRules({ rules, functionName: "createHolidayPredicate" });
    const zone = resolveTimeZone({
        functionName: "createHolidayPredicate",
        timeZone,
    });
    const cache = new Map<number, HolidayType[]>();

    return (date) => {
        const instant = readDateInput({
            functionName: "createHolidayPredicate",
            value: date,
            timeZone: zone,
        });
        if (instant === undefined) return false;

        const { year, month, day } = readDateParts({
            epochMilliseconds: instant.getTime(),
            timeZone: zone,
        });
        return (
            holidayOnDate({
                date: { year, month, day },
                matchObservedDate: matchObservedDate ?? true,
                holidaysOfYear: (holidayYear) => {
                    let holidays = cache.get(holidayYear);
                    if (holidays === undefined) {
                        holidays = holidaysInYear({ year: holidayYear, rules });
                        cache.set(holidayYear, holidays);
                    }

                    return holidays;
                },
            }) !== undefined
        );
    };
}
