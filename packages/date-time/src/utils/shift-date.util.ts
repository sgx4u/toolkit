import type { AddDurationArgumentsType } from "../add-duration/add-duration.type.js";
import { addDurationToInstant } from "./arithmetic.util.js";
import { dateFromInstant, readDateInput } from "./date-input.util.js";
import { negatedDuration, readDuration } from "./duration.util.js";
import {
    resolveDisambiguation,
    resolveOverflow,
    resolveTimeZone,
} from "./time-zone.util.js";

/**
 * Moves a date by a duration, for `addDuration` and `subtractDuration`.
 *
 * @param direction - `1` adds the duration and `-1` subtracts it.
 * @returns A new `Date`, or `undefined` when `date` or `duration` is not usable.
 * @throws {@link RangeError} When an option is not usable, or `"reject"` hits a day or time that does not exist.
 */
export function shiftDate({
    date,
    duration,
    timeZone,
    disambiguation,
    overflow,
    direction,
    functionName,
}: AddDurationArgumentsType & {
    direction: 1 | -1;
    functionName: string;
}): Date | undefined {
    const zone = resolveTimeZone({ functionName, timeZone });
    const resolvedOverflow = resolveOverflow({ functionName, value: overflow });
    const resolvedDisambiguation = resolveDisambiguation({
        functionName,
        value: disambiguation,
    });
    const start = readDateInput({ functionName, value: date, timeZone: zone });
    const checked = readDuration(duration);
    if (start === undefined || checked === undefined) return undefined;

    return dateFromInstant(
        addDurationToInstant({
            functionName,
            epochMilliseconds: start.getTime(),
            duration: direction === 1 ? checked : negatedDuration(checked),
            timeZone: zone,
            disambiguation: resolvedDisambiguation,
            overflow: resolvedOverflow,
        }),
    );
}
