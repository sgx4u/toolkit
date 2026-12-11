import type { TimeZoneTransitionType } from "../types/time-zone.type.js";
import { readDateParts } from "./time-zone.util.js";

const stepMilliseconds = 6 * 3_600_000;
const millisecondsPerMinute = 60_000;

/**
 * Offset changes inside `[start, end)`.
 *
 * The scan steps at most six hours, then binary-searches to the millisecond.
 *
 * @param end - The exclusive end.
 * @param timeZone - An IANA zone or fixed offset.
 * @returns The transitions, oldest first.
 */
export function transitionsBetween({
    start,
    end,
    timeZone,
}: {
    start: number;
    end: number;
    timeZone: string;
}): TimeZoneTransitionType[] {
    const transitions: TimeZoneTransitionType[] = [];
    let cursor = start;
    let offset = offsetMilliseconds({ epochMilliseconds: cursor, timeZone });
    const offsetBeforeStart = offsetMilliseconds({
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
    while (cursor < end) {
        const probe = Math.min(cursor + stepMilliseconds, end);
        const probeOffset = offsetMilliseconds({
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
                offsetMilliseconds({ epochMilliseconds: middle, timeZone }) ===
                offset
            ) {
                low = middle;
            } else {
                high = middle;
            }
        }

        const offsetAfter = offsetMilliseconds({
            epochMilliseconds: high,
            timeZone,
        });
        if (offsetAfter !== offset && high < end) {
            transitions.push({
                instant: new Date(high),
                offsetMinutesBefore: offset / millisecondsPerMinute,
                offsetMinutesAfter: offsetAfter / millisecondsPerMinute,
            });
            offset = offsetAfter;
            cursor = high;
            continue;
        }
        cursor = probe;
        offset = probeOffset;
    }

    return transitions;
}

function offsetMilliseconds({
    epochMilliseconds,
    timeZone,
}: {
    epochMilliseconds: number;
    timeZone: string;
}): number {
    return Math.round(
        readDateParts({ epochMilliseconds, timeZone }).offsetMinutes *
            millisecondsPerMinute,
    );
}
