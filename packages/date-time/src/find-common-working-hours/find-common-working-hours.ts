import type { DurationType } from "../types/duration.type.js";
import type { IntervalType } from "../types/interval.type.js";
import { createDayClock } from "../utils/civil-day.util.js";
import { isUsableStep, readDuration } from "../utils/duration.util.js";
import { measureDuration } from "../utils/duration-length.util.js";
import {
    intersectionOf,
    readIntervalOrUndefined,
} from "../utils/interval.util.js";
import { createOpeningHours } from "../utils/opening-hours.util.js";
import type { OpeningHoursType } from "../utils/opening-hours.util.js";
import { resolveTimeZone } from "../utils/time-zone.util.js";
import type { FindCommonWorkingHoursArgumentsType } from "./find-common-working-hours.type.js";

// Opening hours are searched for 400 days. A year stays inside that in the zone
// of every participant, where the window can cover two more calendar days.
const maximumWindowDays = 366;
const maximumResultCount = 100_000;

/**
 * Returns the intervals inside `within` when every participant is at work.
 *
 * Each participant has a `timeZone` and the weekly schedule `isOpenAt`
 * takes, including closures. A range whose end is not after its start
 * continues past midnight. The result is the intersection of those open
 * stretches, clipped to `within`, in order. With no participants the
 * condition holds at every instant, so the result is `within` itself, or
 * an empty list when `within` is empty. `shortest` drops a stretch whose
 * length is less than that duration, measured from the start of the
 * stretch. A `within` that ends more than 366 calendar days
 * after the day it starts on, more than 100000 stretches, a
 * schedule, duration, interval or zone that cannot be used, or a
 * `shortest` that does not move time forward, gives `undefined`. The
 * returned `Date` objects are new, and the inputs are not mutated.
 *
 * @returns The common working hours, or `undefined` when the call has no usable answer.
 * @example
 * findCommonWorkingHours({
 *     participants: [
 *         {
 *             timeZone: "UTC",
 *             schedule: { hours: { 4: [{ start: "09:00", end: "17:00" }] } },
 *         },
 *         {
 *             timeZone: "UTC",
 *             schedule: { hours: { 4: [{ start: "13:00", end: "18:00" }] } },
 *         },
 *     ],
 *     within: {
 *         start: "2026-11-26T00:00:00Z",
 *         end: "2026-11-27T00:00:00Z",
 *     },
 *     timeZone: "UTC",
 * })?.[0]?.start.toISOString() // "2026-11-26T13:00:00.000Z"
 * @see {@link isOpenAt} Reports whether a weekly schedule is open at a date.
 * @see {@link isWithinBusinessHours} Reports whether a business calendar is open.
 * @see {@link findAvailableSlots} Finds free slots of a fixed length inside a window.
 * @see {@link getIntervalIntersection} Returns the shared part of two intervals.
 */
export function findCommonWorkingHours(
    findCommonWorkingHoursArguments: FindCommonWorkingHoursArgumentsType,
): IntervalType[] | undefined {
    const { participants, within, shortest, timeZone } =
        findCommonWorkingHoursArguments;
    const zone = resolveTimeZone({ timeZone });
    if (zone === undefined) return undefined;

    const window = readIntervalOrUndefined({
        value: within,
        timeZone: zone,
    });
    if (window === undefined) return undefined;

    const clock = createDayClock({ timeZone: zone });
    if (
        clock.dayOf({ epochMilliseconds: window.end.getTime() }) -
            clock.dayOf({ epochMilliseconds: window.start.getTime() }) >
        maximumWindowDays
    ) {
        return undefined;
    }

    let shortestLength: DurationType | undefined;
    if (shortest !== undefined) {
        shortestLength = readDuration(shortest);
        if (shortestLength === undefined || !isUsableStep(shortestLength)) {
            return undefined;
        }
    }

    const hours: OpeningHoursType[] = [];
    for (const participant of participants) {
        const participantZone = resolveTimeZone({
            timeZone: participant.timeZone,
        });
        if (participantZone === undefined) return undefined;

        const opening = createOpeningHours({
            schedule: participant.schedule,
            timeZone: participantZone,
        });
        if (opening === undefined) return undefined;

        hours.push(opening);
    }

    const start = window.start.getTime();
    const end = window.end.getTime();
    if (end <= start) return [];

    let common: IntervalType[] = [
        { start: new Date(start), end: new Date(end) },
    ];
    for (const opening of hours) {
        const open = openIntervals({ hours: opening, start, end });
        if (open === undefined) return undefined;

        common = intersectIntervalLists({ first: common, second: open });
    }

    if (shortestLength === undefined) return common;

    const kept: IntervalType[] = [];
    for (const interval of common) {
        const length = measureDuration({
            duration: shortestLength,
            relativeTo: interval.start,
            timeZone: zone,
        });
        if (length === undefined) return undefined;
        if (interval.end.getTime() - interval.start.getTime() >= length) {
            kept.push(interval);
        }
    }

    return kept;
}

/**
 * Open stretches of one schedule inside `[start, end)`.
 *
 * @returns The stretches in order, or `undefined` when there are more than 100000.
 */
function openIntervals({
    hours,
    start,
    end,
}: {
    hours: OpeningHoursType;
    start: number;
    end: number;
}): IntervalType[] | undefined {
    const intervals: IntervalType[] = [];
    let opening: number | undefined = hours.isOpen({ epochMilliseconds: start })
        ? start
        : hours.nextOpening({ epochMilliseconds: start });
    while (opening !== undefined && opening < end) {
        if (intervals.length === maximumResultCount) return undefined;

        const closing = Math.min(
            hours.nextClosing({ epochMilliseconds: opening }) ?? end,
            end,
        );
        intervals.push({ start: new Date(opening), end: new Date(closing) });
        opening = hours.nextOpening({ epochMilliseconds: closing });
    }

    return intervals;
}

/** The shared parts of two sorted lists of intervals. */
function intersectIntervalLists({
    first,
    second,
}: {
    first: readonly IntervalType[];
    second: readonly IntervalType[];
}): IntervalType[] {
    const shared: IntervalType[] = [];
    let firstIndex = 0;
    let secondIndex = 0;
    while (firstIndex < first.length && secondIndex < second.length) {
        const left = first[firstIndex] as IntervalType;
        const right = second[secondIndex] as IntervalType;
        const overlap = intersectionOf({ first: left, second: right });
        if (overlap !== undefined) shared.push(overlap);

        if (left.end.getTime() < right.end.getTime()) firstIndex += 1;
        else secondIndex += 1;
    }

    return shared;
}
