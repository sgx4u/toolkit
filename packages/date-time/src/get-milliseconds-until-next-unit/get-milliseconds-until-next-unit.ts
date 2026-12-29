import { endOfInstant } from "../utils/arithmetic.util.js";
import { isArgumentsObject } from "../utils/arguments.util.js";
import { readNowInput } from "../utils/date-input.util.js";
import { resolveTimeZone } from "../utils/time-zone.util.js";
import type { TimeUnitType } from "../types/time.type.js";
import type { GetMillisecondsUntilNextUnitArgumentsType } from "./get-milliseconds-until-next-unit.type.js";

/**
 * Returns the delay until the next unit boundary.
 *
 * The call takes the unit itself or one arguments object; an argument that is
 * a string is the unit. The result is in `(0, unit length]`. At an exact
 * boundary it is the full length of the following unit, never zero, so a
 * timer can schedule the next aligned wake-up. Weeks start on `weekStartsOn`.
 * An unusable `now` or zone gives `undefined`.
 *
 * @returns Milliseconds until that boundary, or `undefined` when `now` is not usable.
 * @example
 * getMillisecondsUntilNextUnit({ unit: "hour", now: "2026-01-01T00:00:00Z", timeZone: "UTC" }) // 3600000
 * getMillisecondsUntilNextUnit({ unit: "hour", now: "2026-01-01T00:30:00Z", timeZone: "UTC" }) // 1800000
 * getMillisecondsUntilNextUnit({ unit: "week", now: "2026-01-01T00:00:00Z", timeZone: "UTC", weekStartsOn: 1 }) // 345600000
 * @see {@link getCountdownParts} Breaks a remaining duration into fields.
 * @see {@link getRelativeTimeParts} Breaks the distance from now into fields.
 * @see {@link isSameUnit} Reports whether two dates fall in the same unit.
 */
export function getMillisecondsUntilNextUnit(
    input: TimeUnitType | GetMillisecondsUntilNextUnitArgumentsType,
): number | undefined {
    const {
        unit,
        now,
        timeZone,
        weekStartsOn = 1,
    }: GetMillisecondsUntilNextUnitArgumentsType = isArgumentsObject(input)
        ? input
        : { unit: input };
    const zone = resolveTimeZone({ timeZone });
    if (zone === undefined) return undefined;

    const reference = readNowInput({ now, timeZone: zone });
    if (reference === undefined) return undefined;

    const current = reference.getTime();
    const nextBoundary =
        endOfInstant({
            epochMilliseconds: current,
            unit,
            timeZone: zone,
            weekStartsOn,
        }) + 1;

    return nextBoundary - current;
}
