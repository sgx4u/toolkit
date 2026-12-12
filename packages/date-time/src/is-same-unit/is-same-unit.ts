import { startOfInstant } from "../utils/arithmetic.util.js";
import { readDateInput } from "../utils/date-input.util.js";
import {
    resolveTimeZone,
    resolveWeekStartsOn,
} from "../utils/time-zone.util.js";
import { assertTimeUnit } from "../utils/unit.util.js";
import type { IsSameUnitArgumentsType } from "./is-same-unit.type.js";

/**
 * Reports whether two dates fall in the same unit in a time zone.
 *
 * A week uses `weekStartsOn`, which defaults to Monday. The comparison is
 * the start of that unit, so a daylight-saving day still counts as one day.
 * A value that is not a real date returns `false`.
 *
 * @throws {@link RangeError} When the unit, zone, or `weekStartsOn` is invalid.
 * @example
 * isSameUnit({
 *   first: "2024-06-15T23:00:00Z",
 *   second: "2024-06-16T02:00:00Z",
 *   unit: "day",
 *   timeZone: "Asia/Kolkata",
 * }); // true
 */
export function isSameUnit({
    first,
    second,
    unit,
    timeZone,
    weekStartsOn,
}: IsSameUnitArgumentsType): boolean {
    const zone = resolveTimeZone({ functionName: "isSameUnit", timeZone });
    const checkedWeekStartsOn = resolveWeekStartsOn({
        weekStartsOn: weekStartsOn,
        functionName: "isSameUnit",
    });
    const checkedUnit = assertTimeUnit({
        functionName: "isSameUnit",
        value: unit,
    });
    const firstInstant = readDateInput({
        functionName: "isSameUnit",
        value: first,
        timeZone: zone,
    });
    const secondInstant = readDateInput({
        functionName: "isSameUnit",
        value: second,
        timeZone: zone,
    });
    if (firstInstant === undefined || secondInstant === undefined) return false;

    const firstStart = startOfInstant({
        epochMilliseconds: firstInstant.getTime(),
        unit: checkedUnit,
        timeZone: zone,
        weekStartsOn: checkedWeekStartsOn,
    });
    const secondStart = startOfInstant({
        epochMilliseconds: secondInstant.getTime(),
        unit: checkedUnit,
        timeZone: zone,
        weekStartsOn: checkedWeekStartsOn,
    });
    return firstStart === secondStart;
}
