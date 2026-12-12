import type { WeeklyScheduleType } from "../types/schedule.type.js";
import type { WeekdayType } from "../types/time.type.js";
import { readTimeRange } from "./business-config.util.js";
import {
    createDayClock,
    rangeSpanOnDay,
    weekdayOfDay,
    type ParsedRangeType,
    type SpanType,
} from "./civil-day.util.js";
import { rangeError, typeError } from "./error.util.js";
import { gregorianDayNumber, isRealGregorianDay } from "./gregorian.util.js";
import {
    createOpenTimeline,
    type OpenTimelineType,
} from "./open-timeline.util.js";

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
 * Checks a weekly schedule and reads it in a zone.
 *
 * @param timeZone - A checked zone.
 * @throws {@link TypeError} When `schedule` is not a weekly schedule or a part has the wrong shape.
 * @throws {@link RangeError} When a weekday, range, or closure in `schedule` is not valid.
 */
export function createOpeningHours({
    schedule,
    timeZone,
    functionName,
}: {
    schedule: WeeklyScheduleType;
    timeZone: string;
    functionName: string;
}): OpeningHoursType {
    const { rangesByWeekday, closedDays } = readSchedule({
        schedule,
        functionName,
    });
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
 * Follows open time that continues from one day into the next.
 *
 * @param from - An instant where open time ended for the day.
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
 * Checks a schedule and reads its ranges and closures.
 *
 * @throws {@link TypeError} When a part of the schedule has the wrong shape.
 * @throws {@link RangeError} When a weekday, range, or closure is not valid.
 */
function readSchedule({
    schedule,
    functionName,
}: {
    schedule: WeeklyScheduleType;
    functionName: string;
}): ReadScheduleType {
    if (schedule === null || typeof schedule !== "object") {
        throw typeError({
            functionName,
            argumentName: "schedule",
            requirement: "a weekly schedule",
            value: schedule,
        });
    }

    const hours: unknown = schedule.hours;
    if (hours === null || typeof hours !== "object" || Array.isArray(hours)) {
        throw typeError({
            functionName,
            argumentName: "schedule.hours",
            requirement: "an object of time ranges by ISO weekday",
            value: hours,
        });
    }

    const rangesByWeekday = new Map<number, readonly ParsedRangeType[]>();
    for (const [key, ranges] of Object.entries(hours)) {
        const path = `schedule.hours[${key}]`;
        if (!/^[1-7]$/.test(key)) {
            throw rangeError({
                functionName,
                argumentName: path,
                requirement: "an ISO weekday from 1 to 7",
                value: key,
            });
        }

        if (!Array.isArray(ranges)) {
            throw typeError({
                functionName,
                argumentName: path,
                requirement: "an array of time ranges",
                value: ranges,
            });
        }

        rangesByWeekday.set(
            Number(key) as WeekdayType,
            Array.from(ranges, (range, index) =>
                readTimeRange({
                    range,
                    functionName,
                    argumentName: `${path}[${String(index)}]`,
                }),
            ),
        );
    }

    return {
        rangesByWeekday,
        closedDays: readClosures({ closures: schedule.closures, functionName }),
    };
}

/** @returns The civil day number of each closure. */
function readClosures({
    closures,
    functionName,
}: {
    closures: unknown;
    functionName: string;
}): Set<number> {
    if (closures === undefined) return new Set();
    if (!Array.isArray(closures)) {
        throw typeError({
            functionName,
            argumentName: "schedule.closures",
            requirement: "an array of calendar dates",
            value: closures,
        });
    }

    return new Set(
        Array.from(closures, (closure: unknown, index) => {
            const path = `schedule.closures[${String(index)}]`;
            if (closure === null || typeof closure !== "object") {
                throw typeError({
                    functionName,
                    argumentName: path,
                    requirement: "a calendar date",
                    value: closure,
                });
            }

            const date = closure as {
                year: number;
                month: number;
                day: number;
            };
            if (
                !Number.isInteger(date.year) ||
                !Number.isInteger(date.month) ||
                !Number.isInteger(date.day) ||
                !isRealGregorianDay(date)
            ) {
                throw rangeError({
                    functionName,
                    argumentName: path,
                    requirement: "a real calendar date",
                    value: closure,
                });
            }

            return gregorianDayNumber(date);
        }),
    );
}
