import { calendarBoundariesBetween } from "../utils/arithmetic.util.js";
import { readDateInput } from "../utils/date-input.util.js";
import { rangeError, typeError } from "../utils/error.util.js";
import {
    resolveTimeZone,
    resolveWeekStartsOn,
} from "../utils/time-zone.util.js";
import type { DifferenceInCalendarUnitArgumentsType } from "./difference-in-calendar-unit.type.js";

const calendarUnitNames = ["year", "quarter", "month", "week", "day"] as const;

/**
 * Counts calendar boundaries crossed between two dates.
 *
 * December 31 to January 1 is one year. A week uses `weekStartsOn`.
 *
 * @returns The signed number of boundaries, or `undefined` when either date is not usable.
 * @throws {@link TypeError} When `unit` is not a string.
 * @throws {@link RangeError} When `unit` is not a calendar unit, `weekStartsOn` is invalid, or `timeZone` is unusable.
 * @example
 * differenceInCalendarUnit({
 *   later: "2027-01-01T00:00:00Z",
 *   earlier: "2026-12-31T00:00:00Z",
 *   unit: "year",
 *   timeZone: "UTC",
 * }); // 1
 */
export function differenceInCalendarUnit({
    later,
    earlier,
    unit,
    timeZone,
    weekStartsOn,
}: DifferenceInCalendarUnitArgumentsType): number | undefined {
    if (typeof unit !== "string") {
        throw typeError({
            functionName: "differenceInCalendarUnit",
            argumentName: "unit",
            requirement: "a calendar unit",
            value: unit,
        });
    }

    if (!(calendarUnitNames as readonly string[]).includes(unit)) {
        throw rangeError({
            functionName: "differenceInCalendarUnit",
            argumentName: "unit",
            requirement: "a calendar unit",
            value: unit,
        });
    }

    const zone = resolveTimeZone({
        functionName: "differenceInCalendarUnit",
        timeZone,
    });
    const weekStart = resolveWeekStartsOn({
        weekStartsOn: weekStartsOn,
        functionName: "differenceInCalendarUnit",
    });
    const laterInstant = readDateInput({
        functionName: "differenceInCalendarUnit",
        value: later,
        timeZone: zone,
    });
    const earlierInstant = readDateInput({
        functionName: "differenceInCalendarUnit",
        value: earlier,
        timeZone: zone,
    });

    if (laterInstant === undefined || earlierInstant === undefined) {
        return undefined;
    }

    return calendarBoundariesBetween({
        functionName: "differenceInCalendarUnit",
        laterEpoch: laterInstant.getTime(),
        earlierEpoch: earlierInstant.getTime(),
        unit,
        timeZone: zone,
        weekStartsOn: weekStart,
    });
}
