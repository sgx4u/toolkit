import type { IcsCalendarEventType } from "../types/ics.type.js";
import type { RecurrenceRuleType } from "../types/recurrence.type.js";
import { addDurationToInstant } from "./arithmetic.util.js";
import { readDateInput } from "./date-input.util.js";
import { clockMilliseconds, readDuration } from "./duration.util.js";
import { addGregorianDays } from "./gregorian.util.js";
import { formatIcsStamp, moveWallTime } from "./ics-date.util.js";
import { formatRecurrenceText, readRecurrenceRule } from "./recurrence.util.js";
import { readDateParts, resolveTimeZone } from "./time-zone.util.js";
import { startOfCivilDay } from "./wall-time.util.js";

/**
 * Finds the exclusive end of an event.
 *
 * A timed event without `end` and `duration` ends at its start, and an
 * all-day event without them lasts one day.
 *
 * @returns The end, or `undefined` when it cannot be read, both `end` and `duration` are set, it is before the start, or an all-day event does not end on a later day.
 */
export function readIcsEnd({
    event,
    start,
    allDay,
    timeZone,
}: {
    event: Pick<IcsCalendarEventType, "end" | "duration">;
    start: number;
    allDay: boolean;
    timeZone: string;
}): number | undefined {
    const end = readEnd({ event, start, allDay, timeZone });
    if (end === undefined || !allDay) {
        return end === undefined || end < start ? undefined : end;
    }

    const startDay = formatIcsStamp({ instant: start, timeZone })?.slice(0, 8);
    const endDay = formatIcsStamp({ instant: end, timeZone })?.slice(0, 8);

    return startDay !== undefined && endDay !== undefined && endDay > startDay
        ? end
        : undefined;
}

/** Reads the end as written, or gives `undefined` when `end` and `duration` give none. */
function readEnd({
    event: { end, duration },
    start,
    allDay,
    timeZone,
}: {
    event: Pick<IcsCalendarEventType, "end" | "duration">;
    start: number;
    allDay: boolean;
    timeZone: string;
}): number | undefined {
    if (end !== undefined) {
        return duration === undefined
            ? readDateInput({ value: end, timeZone })?.getTime()
            : undefined;
    }

    if (duration === undefined) {
        if (!allDay) return start;

        const parts = readDateParts({ epochMilliseconds: start, timeZone });

        return startOfCivilDay({
            date: addGregorianDays({ ...parts, dayCount: 1 }),
            timeZone,
        });
    }

    const length = readDuration(duration);
    if (length === undefined) return undefined;

    const reached = addDurationToInstant({
        epochMilliseconds: start,
        duration: length,
        timeZone,
        disambiguation: "compatible",
        overflow: "constrain",
    });
    // A length in days ends where a day starts. The wall time of `start` is
    // not that when the first day had no midnight.
    if (reached === undefined || !allDay || clockMilliseconds(length) !== 0) {
        return reached;
    }

    return startOfCivilDay({
        date: readDateParts({ epochMilliseconds: reached, timeZone }),
        timeZone,
    });
}

/**
 * Finds the zone of each series: the events without a `recurrenceId`, by
 * `uid`. The `recurrenceId` of a replacement event is read in that zone.
 *
 * A series takes the zone of its rule, else its own, else `timeZone`. A zone
 * that cannot be used is left out.
 */
export function readIcsSeriesTimeZones({
    events,
    timeZone,
}: {
    events: readonly IcsCalendarEventType[];
    timeZone: string;
}): Map<string, string> {
    const zones = new Map<string, string>();
    for (const event of events) {
        if (event.recurrenceId !== undefined) continue;

        const zone = resolveTimeZone({
            timeZone: event.recurrence?.timeZone ?? event.timeZone ?? timeZone,
        });
        if (zone !== undefined) zones.set(event.uid, zone);
    }

    return zones;
}

/** How an event repeats: its `RRULE` line, and the dates that line cannot hold. */
export type IcsRecurrenceType = {
    line: string;
    additionalDates: readonly Date[];
    excludedDates: readonly Date[];
};

/**
 * Writes the `RRULE` line of an event.
 *
 * `UNTIL` is a day for an all-day event and a UTC time otherwise, as RFC
 * 5545 asks. The line does not name the zone of the event.
 *
 * @returns The line and the other dates, or `undefined` when the rule breaks RFC 5545.
 */
export function formatIcsRecurrence({
    recurrence,
    start,
    allDay,
    timeZone,
}: {
    recurrence: RecurrenceRuleType;
    start: number;
    allDay: boolean;
    timeZone: string;
}): IcsRecurrenceType | undefined {
    const rule = readRecurrenceRule({
        rule: { ...recurrence, start: new Date(start) },
    });
    if (rule === undefined) return undefined;

    const {
        additionalDates = [],
        excludedDates = [],
        until,
        timeZone: _timeZone,
        ...pattern
    } = rule;
    const line = formatRecurrenceText({
        ...pattern,
        ...(until === undefined
            ? {}
            : {
                  until: allDay
                      ? new Date(
                            moveWallTime({
                                instant: until.getTime(),
                                from: timeZone,
                                to: "UTC",
                            }),
                        )
                      : until,
              }),
    })?.split("\n")[1];
    if (line === undefined) return undefined;

    return {
        line: allDay ? line.replace(/(UNTIL=\d{8})T\d{6}Z/, "$1") : line,
        additionalDates,
        excludedDates,
    };
}
