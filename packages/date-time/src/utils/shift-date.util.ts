import type { AddDurationArgumentsType } from "../add-duration/add-duration.type.js";
import { addDurationToInstant } from "./arithmetic.util.js";
import { dateFromInstant, readDateInput } from "./date-input.util.js";
import { negatedDuration, readDuration } from "./duration.util.js";
import { resolveTimeZone } from "./time-zone.util.js";

/**
 * Moves a date by a duration, for `addDuration` and `subtractDuration`.
 *
 * @returns A new `Date`, or `undefined` when `date`, `duration`, or an option is not usable, or `"reject"` hits a day or time that does not exist.
 */
export function shiftDate({
    shiftArguments,
    direction,
}: {
    shiftArguments: AddDurationArgumentsType;
    direction: 1 | -1;
}): Date | undefined {
    const {
        date,
        duration,
        timeZone,
        disambiguation = "compatible",
        overflow = "constrain",
    } = shiftArguments;
    const zone = resolveTimeZone({ timeZone });
    if (zone === undefined) return undefined;

    const start = readDateInput({ value: date, timeZone: zone });
    const checked = readDuration(duration);
    if (start === undefined || checked === undefined) return undefined;

    const instant = addDurationToInstant({
        epochMilliseconds: start.getTime(),
        duration: direction === 1 ? checked : negatedDuration(checked),
        timeZone: zone,
        disambiguation,
        overflow,
    });
    if (instant === undefined) return undefined;

    return dateFromInstant(instant);
}
