import type { DayClockType, SpanType } from "./civil-day.util.js";

/** Open time on a line of instants, read one civil day at a time. */
export type OpenTimelineType = {
    /** Whether the instant is open. */
    isOpen: (argumentsObject: { epochMilliseconds: number }) => boolean;
    /**
     * The open time that contains the instant, from the instant on, or the
     * next open time after it. A span ends at midnight when open time
     * continues into the next day.
     *
     * @returns The span, or `undefined` when none is found within the day limit.
     */
    spanFrom: (argumentsObject: {
        epochMilliseconds: number;
    }) => SpanType | undefined;
    /**
     * The open time that ends last before the instant, cut at the instant.
     *
     * @returns The span, or `undefined` when none is found within the day limit.
     */
    spanBefore: (argumentsObject: {
        epochMilliseconds: number;
    }) => SpanType | undefined;
};

/**
 * Builds a timeline from the spans that start on each civil day.
 *
 * A span that starts on one day can run into the next, so the open runs of
 * a day come from the spans of that day and the day before, cut at
 * midnight. Days are visited one by one, but a day that cannot hold open
 * time is skipped through `adjacentActiveDay`.
 *
 * @param spansStartingOn - The spans that start on a civil day, in any order.
 * @param adjacentActiveDay - The nearest day after, or before, a day that can hold open time.
 * @param maximumDays - How many days all searches on this timeline may visit together.
 * @param horizonDay - The last day a search may visit.
 */
export function createOpenTimeline({
    clock,
    spansStartingOn,
    adjacentActiveDay,
    maximumDays = Number.POSITIVE_INFINITY,
    horizonDay = Number.POSITIVE_INFINITY,
}: {
    clock: DayClockType;
    spansStartingOn: (argumentsObject: { day: number }) => SpanType[];
    adjacentActiveDay: (argumentsObject: {
        day: number;
        direction: 1 | -1;
    }) => number;
    maximumDays?: number;
    horizonDay?: number;
}): OpenTimelineType {
    const spansByDay = new Map<number, SpanType[]>();
    const runsByDay = new Map<number, SpanType[]>();
    let visitedDays = 0;
    let lastVisitedDay: number | undefined;

    function spansOf(day: number): SpanType[] {
        let spans = spansByDay.get(day);
        if (spans === undefined) {
            spans = spansStartingOn({ day });
            spansByDay.set(day, spans);
        }

        return spans;
    }

    function runsOf(day: number): SpanType[] {
        let runs = runsByDay.get(day);
        if (runs === undefined) {
            runs = runsOnDay({
                spans: [...spansOf(day - 1), ...spansOf(day)],
                dayStart: clock.startOf({ day }),
                dayEnd: clock.startOf({ day: day + 1 }),
            });
            runsByDay.set(day, runs);
        }

        return runs;
    }

    function visit(day: number): boolean {
        if (day !== lastVisitedDay) {
            lastVisitedDay = day;
            visitedDays += 1;
        }

        return visitedDays <= maximumDays && day <= horizonDay;
    }

    return {
        isOpen: ({ epochMilliseconds }) =>
            runsOf(clock.dayOf({ epochMilliseconds })).some(
                (run) =>
                    run.start <= epochMilliseconds &&
                    epochMilliseconds < run.end,
            ),
        spanFrom: ({ epochMilliseconds }) => {
            let day = clock.dayOf({ epochMilliseconds });
            while (visit(day)) {
                for (const run of runsOf(day)) {
                    if (run.end > epochMilliseconds) {
                        return {
                            start: Math.max(run.start, epochMilliseconds),
                            end: run.end,
                        };
                    }
                }

                day = adjacentActiveDay({ day, direction: 1 });
            }

            return undefined;
        },
        spanBefore: ({ epochMilliseconds }) => {
            let day = clock.dayOf({ epochMilliseconds });
            while (visit(day)) {
                for (const run of [...runsOf(day)].reverse()) {
                    if (run.start < epochMilliseconds) {
                        return {
                            start: run.start,
                            end: Math.min(run.end, epochMilliseconds),
                        };
                    }
                }

                day = adjacentActiveDay({ day, direction: -1 });
            }

            return undefined;
        },
    };
}

/**
 * Joins overlapping or touching spans and cuts them to one day.
 *
 * @returns Sorted runs inside `[dayStart, dayEnd)`.
 */
function runsOnDay({
    spans,
    dayStart,
    dayEnd,
}: {
    spans: readonly SpanType[];
    dayStart: number;
    dayEnd: number;
}): SpanType[] {
    const sorted = spans
        .map((span) => ({
            start: Math.max(span.start, dayStart),
            end: Math.min(span.end, dayEnd),
        }))
        .filter((span) => span.end > span.start)
        .sort((first, second) => first.start - second.start);
    const runs: SpanType[] = [];
    for (const span of sorted) {
        const last = runs[runs.length - 1];
        if (last !== undefined && span.start <= last.end) {
            last.end = Math.max(last.end, span.end);
        } else {
            runs.push(span);
        }
    }

    return runs;
}
