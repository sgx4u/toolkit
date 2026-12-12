import { readDateInput } from "../utils/date-input.util.js";
import { readIntervalOrUndefined } from "../utils/interval.util.js";
import { assertOptionalTimeZone } from "../utils/time-zone.util.js";
import type { IsWithinIntervalArgumentsType } from "./is-within-interval.type.js";

/**
 * Reports whether a date is inside a half-open interval.
 *
 * The start is included and the end is excluded, so an empty interval
 * contains nothing. An interval that is not usable, including one whose
 * end is before its start, returns `false`. A value that is not a real
 * date returns `false`.
 *
 * A date-only string is midnight in `timeZone`.
 *
 * @throws {@link RangeError} When `timeZone` is not usable.
 * @example
 * isWithinInterval({
 *   date: "2026-01-01T12:00:00Z",
 *   interval: {
 *     start: new Date("2026-01-01T00:00:00Z"),
 *     end: new Date("2026-01-02T00:00:00Z"),
 *   },
 * }); // true
 */
export function isWithinInterval({
    date,
    interval,
    timeZone,
}: IsWithinIntervalArgumentsType): boolean {
    const zone = assertOptionalTimeZone({
        functionName: "isWithinInterval",
        timeZone,
    });
    const checked = readIntervalOrUndefined({
        functionName: "isWithinInterval",
        value: interval,
        timeZone: zone,
    });
    if (checked === undefined) return false;

    const instant = readDateInput({
        functionName: "isWithinInterval",
        value: date,
        timeZone: zone,
    });
    if (instant === undefined) return false;

    const instantTime = instant.getTime();
    return (
        instantTime >= checked.start.getTime() &&
        instantTime < checked.end.getTime()
    );
}
