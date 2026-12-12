import type { CalendarDateType, TimeOfDayType } from "../types/time.type.js";
import {
    UTCEpochMilliseconds,
    type GregorianPartsType,
} from "./gregorian.util.js";
import { findWallTimeInstants, readDateParts } from "./time-zone.util.js";

/**
 * The instant at which a wall time on the civil day of `dayStart` is
 * reached.
 *
 * A window that starts or ends inside a daylight-saving gap starts or ends
 * where the gap ends, so a window that sits entirely inside it is empty.
 */
export function instantOfWallTimeOnDay({
    dayStart,
    time,
    timeZone,
}: {
    functionName: string;
    dayStart: number;
    time: TimeOfDayType;
    timeZone: string;
}): number {
    const { year, month, day } = readDateParts({
        epochMilliseconds: dayStart,
        timeZone,
    });

    return firstInstantAtWallTime({
        parts: {
            year,
            month,
            day,
            hour: time.hour,
            minute: time.minute,
            second: time.second,
            millisecond: time.millisecond,
        },
        timeZone,
    });
}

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
    const target = wallClockMilliseconds(parts);
    let low = candidates[0] as number;
    let high = candidates[candidates.length - 1] as number;
    while (high - low > 1) {
        const middle = Math.floor((low + high) / 2);
        const shown = readDateParts({ epochMilliseconds: middle, timeZone });
        if (wallClockMilliseconds(shown) >= target) {
            high = middle;
        } else {
            low = middle;
        }
    }

    return high;
}

function wallClockMilliseconds(parts: GregorianPartsType): number {
    return UTCEpochMilliseconds({ ...parts, monthIndex: parts.month - 1 });
}
