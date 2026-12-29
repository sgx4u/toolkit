import type { WeeklyScheduleType } from "../types/schedule.type.js";
import { readBusinessHours } from "./business-config.util.js";
import { createDayClock, rangeSpanOnDay } from "./civil-day.util.js";
import type { ParsedRangeType, SpanType } from "./civil-day.util.js";
import {
    gregorianDayNumber,
    isRealGregorianDay,
    weekdayOfDay,
} from "./gregorian.util.js";
import { createOpenTimeline } from "./open-timeline.util.js";
import type { OpenTimelineType } from "./open-timeline.util.js";

const searchDays = 400;

/** A schedule that has been checked, with its closures as civil days. */
type ReadScheduleType = {
    rangesByWeekday: ReadonlyMap<number, readonly ParsedRangeType[]>;
    closedDays: ReadonlySet<number>;
};

/** A checked weekly schedule that answers questions about instants. */
export type OpeningHoursType = {
    /**
     * Whether the schedule is open at an instant.
     *
     * A closure removes that calendar day and any overnight range that starts
     * on it. An overnight range from the previous day still covers this
     * morning when today itself is not closed.
     */
    isOpen: (argumentsObject: { epochMilliseconds: number }) => boolean;
    /**
     * The next time the schedule opens.
     *
     * An instant inside an open stretch is not an opening unless the stretch
     * starts exactly there. Open ranges that touch, such as two ranges that
     * meet or a range that runs to midnight and one that starts at midnight,
     * are one stretch.
     *
     * @returns The next opening, or `undefined` when none exists within 400 days.
     */
    nextOpening: (argumentsObject: {
        epochMilliseconds: number;
    }) => number | undefined;
    /**
     * The next time the schedule closes.
     *
     * When the instant is open, this is the end of the current open stretch.
     * Otherwise it is the end of the next one. A schedule that is open all
     * week has no closing.
     *
     * @returns The next closing, or `undefined` when none exists within 400 days.
     */
    nextClosing: (argumentsObject: {
        epochMilliseconds: number;
    }) => number | undefined;
};

/**
 * A weekly schedule read in a zone.
 *
 * @returns The schedule, or `undefined` when a weekday, range, or closure is not valid.
 */
export function createOpeningHours({
    schedule,
    timeZone,
}: {
    schedule: WeeklyScheduleType;
    timeZone: string;
}): OpeningHoursType | undefined {
    const read = readSchedule({ schedule });
    if (read === undefined) return undefined;

    const { rangesByWeekday, closedDays } = read;
    const clock = createDayClock({ timeZone });
    const timelineFrom = (epochMilliseconds: number): TimelineFromType => {
        const firstDay = clock.dayOf({ epochMilliseconds });
        const timeline = createOpenTimeline({
            clock,
            horizonDay: firstDay + searchDays,
            spansStartingOn: ({ day }): SpanType[] => {
                if (closedDays.has(day)) return [];

                const nextDayOpen = !closedDays.has(day + 1);

                return (rangesByWeekday.get(weekdayOfDay(day)) ?? []).flatMap(
                    (range) => {
                        const span = rangeSpanOnDay({
                            clock,
                            day,
                            range,
                            nextDayOpen,
                        });

                        return span === undefined ? [] : [span];
                    },
                );
            },
            adjacentActiveDay: ({ day, direction }) => day + direction,
        });

        return {
            timeline,
            horizonEnd: clock.startOf({ day: firstDay + searchDays + 1 }),
        };
    };

    return {
        isOpen: ({ epochMilliseconds }) =>
            timelineFrom(epochMilliseconds).timeline.isOpen({
                epochMilliseconds,
            }),
        nextOpening: ({ epochMilliseconds }) => {
            const from = timelineFrom(epochMilliseconds);
            const span = from.timeline.spanFrom({ epochMilliseconds });
            if (span === undefined) return undefined;
            if (span.start > epochMilliseconds) return span.start;
            if (
                !from.timeline.isOpen({
                    epochMilliseconds: epochMilliseconds - 1,
                })
            ) {
                return epochMilliseconds;
            }

            const closing = stretchEnd({ ...from, from: span.end });
            if (closing === undefined) return undefined;

            return from.timeline.spanFrom({ epochMilliseconds: closing })
                ?.start;
        },
        nextClosing: ({ epochMilliseconds }) => {
            const from = timelineFrom(epochMilliseconds);
            const span = from.timeline.spanFrom({ epochMilliseconds });

            return span === undefined
                ? undefined
                : stretchEnd({ ...from, from: span.end });
        },
    };
}

/** A timeline that searches 400 days from one instant, and where that ends. */
type TimelineFromType = { timeline: OpenTimelineType; horizonEnd: number };

/**
 * A schedule's ranges and closures.
 *
 * @returns The ranges and closed days, or `undefined` when a weekday, range, or closure is not valid.
 */
function readSchedule({
    schedule,
}: {
    schedule: WeeklyScheduleType;
}): ReadScheduleType | undefined {
    const hours = schedule.hours;
    const rangesByWeekday = new Map<number, readonly ParsedRangeType[]>();
    for (const [key, ranges] of Object.entries(hours)) {
        if (ranges === undefined) continue;
        if (!/^[1-7]$/.test(key)) return undefined;

        const parsed = readBusinessHours({ businessHours: ranges });
        if (parsed === undefined) return undefined;

        rangesByWeekday.set(Number(key), parsed);
    }

    const closedDays = readClosures({ closures: schedule.closures });
    if (closedDays === undefined) return undefined;

    return { rangesByWeekday, closedDays };
}

/**
 * Follows open time that continues from one day into the next.
 *
 * @returns The first instant that is closed, or `undefined` when open time continues to the end of the search.
 */
function stretchEnd({
    timeline,
    horizonEnd,
    from,
}: TimelineFromType & { from: number }): number | undefined {
    let end = from;
    while (end < horizonEnd) {
        const next = timeline.spanFrom({ epochMilliseconds: end });
        if (next?.start !== end) return end;

        end = next.end;
    }

    return undefined;
}

/**
 * The civil day number of each closure.
 *
 * @returns The days, or `undefined` when a closure is not a real calendar date.
 */
function readClosures({
    closures,
}: {
    closures: WeeklyScheduleType["closures"];
}): Set<number> | undefined {
    if (closures === undefined) return new Set();

    const days = new Set<number>();
    for (const closure of closures) {
        if (
            !Number.isInteger(closure.year) ||
            !Number.isInteger(closure.month) ||
            !Number.isInteger(closure.day) ||
            !isRealGregorianDay(closure)
        ) {
            return undefined;
        }

        days.add(gregorianDayNumber(closure));
    }

    return days;
}
