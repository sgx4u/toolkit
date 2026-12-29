import type { CalendarDateType } from "../types/time.type.js";
import { utcEpochMilliseconds } from "./gregorian.util.js";
import type { GregorianPartsType } from "./gregorian.util.js";
import { findWallTimeInstants, readDateParts } from "./time-zone.util.js";

/**
 * The first instant of a civil day.
 *
 * A midnight that repeats uses the earlier occurrence. A midnight that
 * daylight saving skips uses the first instant that exists.
 */
export function startOfCivilDay({
    date,
    timeZone,
}: {
    date: CalendarDateType;
    timeZone: string;
}): number {
    return firstInstantAtWallTime({
        parts: {
            year: date.year,
            month: date.month,
            day: date.day,
            hour: 0,
            minute: 0,
            second: 0,
            millisecond: 0,
        },
        timeZone,
    });
}

/**
 * The first instant of a civil day the zone had, or `undefined` for a day it
 * skipped whole.
 *
 * A zone that moved across the date line has no instant on the day it
 * skipped: the search for its midnight lands on the following day.
 */
export function startOfExistingCivilDay({
    date,
    timeZone,
}: {
    date: CalendarDateType;
    timeZone: string;
}): number | undefined {
    const start = startOfCivilDay({ date, timeZone });
    const landed = readDateParts({ epochMilliseconds: start, timeZone });

    return landed.day === date.day ? start : undefined;
}

/**
 * The first instant at which the clock shows `parts` or later.
 *
 * A repeated wall time resolves to its earlier instant, and a wall time
 * that a daylight-saving gap skips resolves to the instant the gap ends.
 */
export function firstInstantAtWallTime({
    parts,
    timeZone,
}: {
    parts: GregorianPartsType;
    timeZone: string;
}): number {
    const { matches, candidates } = findWallTimeInstants({ parts, timeZone });
    const match = matches[0];
    if (match !== undefined) return match;

    // The gap ends between the two readings of the skipped wall time.
    const target = utcEpochMilliseconds(parts);
    let low = candidates[0] as number;
    let high = candidates[candidates.length - 1] as number;
    while (high - low > 1) {
        const middle = Math.floor((low + high) / 2);
        const shown = readDateParts({ epochMilliseconds: middle, timeZone });
        if (utcEpochMilliseconds(shown) >= target) {
            high = middle;
        } else {
            low = middle;
        }
    }

    return high;
}
