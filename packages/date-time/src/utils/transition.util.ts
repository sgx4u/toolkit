import type { TimeZoneTransitionType } from "../types/time-zone.type.js";
import {
    maximumEpochMilliseconds,
    offsetMillisecondsAt,
} from "./time-zone.util.js";

/**
 * Two days. A zone that changed and changed back between two probes would be
 * missed, and no IANA zone did so in less than seven days.
 */
const stepMilliseconds = 172_800_000;
const millisecondsPerMinute = 60_000;

/**
 * Offset changes inside `[start, end)`.
 *
 * A bound outside the range of `Date` is moved to its edge. The scan steps
 * by two days, then binary-searches to the millisecond.
 *
 * @returns The transitions, oldest first, at most `limit` of them.
 */
export function transitionsBetween({
    start: requestedStart,
    end: requestedEnd,
    timeZone,
    limit = Number.POSITIVE_INFINITY,
}: {
    start: number;
    end: number;
    timeZone: string;
    limit?: number;
}): TimeZoneTransitionType[] {
    const start = Math.max(requestedStart, -maximumEpochMilliseconds);
    const end = Math.min(requestedEnd, maximumEpochMilliseconds);
    const transitions: TimeZoneTransitionType[] = [];
    let cursor = start;
    let offset = offsetMillisecondsAt({ epochMilliseconds: cursor, timeZone });
    const offsetBeforeStart = offsetMillisecondsAt({
        epochMilliseconds: start - 1,
        timeZone,
    });
    if (start < end && offsetBeforeStart !== offset) {
        transitions.push({
            instant: new Date(start),
            offsetMinutesBefore: offsetBeforeStart / millisecondsPerMinute,
            offsetMinutesAfter: offset / millisecondsPerMinute,
        });
    }

    while (cursor < end && transitions.length < limit) {
        const probe = Math.min(cursor + stepMilliseconds, end);
        const probeOffset = offsetMillisecondsAt({
            epochMilliseconds: probe,
            timeZone,
        });
        if (probeOffset === offset) {
            cursor = probe;
            continue;
        }

        let low = cursor;
        let high = probe;
        while (high - low > 1) {
            const middle = low + Math.floor((high - low) / 2);
            if (
                offsetMillisecondsAt({
                    epochMilliseconds: middle,
                    timeZone,
                }) === offset
            ) {
                low = middle;
            } else {
                high = middle;
            }
        }

        if (high === end) break;

        const offsetAfter = offsetMillisecondsAt({
            epochMilliseconds: high,
            timeZone,
        });
        transitions.push({
            instant: new Date(high),
            offsetMinutesBefore: offset / millisecondsPerMinute,
            offsetMinutesAfter: offsetAfter / millisecondsPerMinute,
        });
        offset = offsetAfter;
        cursor = high;
    }

    return transitions;
}
