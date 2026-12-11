import type { ObservancePolicyType } from "../types/holiday.type.js";
import type { CalendarDateType, WeekdayType } from "../types/time.type.js";
import { assertWorkingDays } from "../utils/business-config.util.js";
import { rangeError, typeError } from "../utils/error.util.js";
import { observeDate } from "../utils/holiday.util.js";
import type { GetObservedDateArgumentsType } from "./get-observed-date.type.js";

const policies = [
    "none",
    "nearest-weekday",
    "next-weekday",
    "next-monday",
] as const;

const defaultWorkingDays = [1, 2, 3, 4, 5] as const;

/**
 * Returns the substitute day when a holiday falls on a weekend.
 *
 * `"nearest-weekday"` moves to the nearest open day. Saturday goes to Friday and Sunday to Monday when those are the closed days. A tie keeps that direction.
 * `"next-weekday"` moves forward to the next day that is not a weekend.
 * `"next-monday"` moves a weekend holiday to Monday. `"none"` returns the date.
 *
 * @throws {@link RangeError} When `policy` is unknown, or `policy` is `"next-weekday"` and `workingDays` names no open weekday.
 * @throws {@link TypeError} When `date` is not a calendar date or `workingDays` is not an array.
 * @example
 * getObservedDate({ date: { year: 2020, month: 7, day: 4 }, policy: "nearest-weekday" }); // { year: 2020, month: 7, day: 3 }
 */
export function getObservedDate({
    date,
    policy,
    workingDays,
}: GetObservedDateArgumentsType): CalendarDateType {
    if (!(policies as readonly string[]).includes(policy)) {
        throw rangeError({
            functionName: "getObservedDate",
            argumentName: "policy",
            requirement: "an observance policy",
            value: policy,
        });
    }

    if (
        typeof date !== "object" ||
        date === null ||
        !Number.isInteger(date.year) ||
        !Number.isInteger(date.month) ||
        !Number.isInteger(date.day)
    ) {
        throw typeError({
            functionName: "getObservedDate",
            argumentName: "date",
            requirement: "a calendar date",
            value: date,
        });
    }

    const open =
        workingDays === undefined
            ? defaultWorkingDays
            : assertWorkingDays({
                  workingDays,
                  functionName: "getObservedDate",
              });
    const weekendDays = weekendFromWorkingDays(open);

    if (policy === "next-weekday" && weekendDays.length === 7) {
        throw rangeError({
            functionName: "getObservedDate",
            argumentName: "workingDays",
            requirement: "at least one open weekday",
            value: workingDays ?? [],
        });
    }

    return observeDate({
        date,
        policy: policy as ObservancePolicyType,
        weekendDays: weekendDays as WeekdayType[],
    });
}

/** @returns Weekdays 1–7 that are not working days. */
function weekendFromWorkingDays(
    workingDays: readonly number[],
): readonly number[] {
    const weekend: number[] = [];
    for (const day of [1, 2, 3, 4, 5, 6, 7] as const) {
        if (!workingDays.includes(day)) {
            weekend.push(day);
        }
    }

    return weekend;
}
