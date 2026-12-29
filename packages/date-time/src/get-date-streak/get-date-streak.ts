import { createDayClock } from "../utils/civil-day.util.js";
import type { DayClockType } from "../utils/civil-day.util.js";
import { readDateList } from "../utils/compare.util.js";
import { dateFromInstant, readDateInput } from "../utils/date-input.util.js";
import { weekdayOfDay } from "../utils/gregorian.util.js";
import { skippedDaysOf } from "../utils/skipped-days.util.js";
import { resolveTimeZone } from "../utils/time-zone.util.js";
import type { WeekdayType } from "../types/time.type.js";
import type {
    DateStreakRunType,
    DateStreakType,
    GetDateStreakArgumentsType,
} from "./get-date-streak.type.js";

/** Consecutive active days, as day numbers. */
type DayRunType = { startDay: number; endDay: number; length: number };

/**
 * Returns the current and longest streaks of a list of activity dates.
 *
 * Each instant counts for its calendar day in `timeZone`, and several
 * instants on one day count once. Activity after `date` is ignored,
 * and a date-only `date` is the start of that day, so pass the current
 * instant to count today.
 * `current` is the run that ends on the calendar day of `date`, or on the
 * previous day that can hold a streak, so a streak stays alive until that
 * day ends. `longest` is the longest run in the activity up to `date`.
 * When two runs share that length, the earlier one is returned. `start`
 * and `end` of a run are the starts of its first and last active days.
 * `restDays` are ISO weekdays that neither break nor lengthen a run, so a
 * Friday and the next Monday stay one run when Saturday and Sunday are
 * rest days. Activity on a rest day is ignored. A day the zone skipped
 * whole, such as 2011-12-30 in `Pacific/Apia`, also neither breaks nor
 * lengthens a run. A clock change does not split a run. An empty `dates`
 * list gives `{ current: undefined, longest: undefined }`. An unusable
 * date or zone gives `undefined`. The work is linear in the number of dates
 * after a sort of the unique days. The inputs are not mutated, and the
 * returned `Date` objects are new.
 *
 * @returns The streaks, or `undefined` when the call has no usable answer.
 * @example
 * getDateStreak({
 *     dates: [
 *         "2026-11-24T12:00:00Z",
 *         "2026-11-25T08:00:00Z",
 *         "2026-11-26T18:00:00Z",
 *     ],
 *     date: "2026-11-26T20:00:00Z",
 *     timeZone: "UTC",
 * })?.current?.length // 3
 * @example
 * getDateStreak({
 *     dates: ["2026-11-20T12:00:00Z", "2026-11-23T12:00:00Z"],
 *     date: "2026-11-23T18:00:00Z",
 *     timeZone: "UTC",
 *     restDays: [6, 7],
 * })?.current?.length // 2
 * @see {@link removeDuplicateDates} Keeps the first date of each calendar day.
 * @see {@link isSameUnit} Reports whether two dates fall on the same day.
 * @see {@link startOfUnit} Returns the start of a calendar day.
 * @see {@link differenceInCalendarUnit} Counts calendar days between two dates.
 */
export function getDateStreak(
    getDateStreakArguments: GetDateStreakArgumentsType,
): DateStreakType | undefined {
    const { dates, date, timeZone, restDays = [] } = getDateStreakArguments;
    const zone = resolveTimeZone({ timeZone });
    if (zone === undefined) return undefined;

    const instant = readDateInput({ value: date, timeZone: zone });
    const activity = readDateList({ values: dates, timeZone: zone });
    if (instant === undefined || activity === undefined) return undefined;

    const clock = createDayClock({ timeZone: zone });
    const skippedDays = new Set(skippedDaysOf(zone));
    const restDaysSet = new Set(restDays);
    const dateTime = instant.getTime();
    const today = clock.dayOf({ epochMilliseconds: dateTime });
    const activeDays = collectActiveDays({
        activity,
        dateTime,
        clock,
        restDays: restDaysSet,
    });

    const runs = collectRuns({
        activeDays,
        restDays: restDaysSet,
        skippedDays,
    });
    const last = runs.at(-1);
    const isAlive =
        last?.endDay === today ||
        last?.endDay ===
            previousStreakDay({
                day: today,
                restDays: restDaysSet,
                skippedDays,
            });

    return {
        current: isAlive ? toStreakRun({ run: last, clock }) : undefined,
        longest: toStreakRun({ run: longestOf(runs), clock }),
    };
}

/** Unique active days at or before `date`, without rest days. */
function collectActiveDays({
    activity,
    dateTime,
    clock,
    restDays,
}: {
    activity: readonly Date[];
    dateTime: number;
    clock: DayClockType;
    restDays: ReadonlySet<WeekdayType>;
}): number[] {
    const unique = new Set<number>();
    for (const instant of activity) {
        const epochMilliseconds = instant.getTime();
        if (epochMilliseconds > dateTime) continue;

        const day = clock.dayOf({ epochMilliseconds });
        if (restDays.has(weekdayOfDay(day))) continue;

        unique.add(day);
    }

    return [...unique].sort((left, right) => left - right);
}

/** The active days grouped into runs, oldest first. */
function collectRuns({
    activeDays,
    restDays,
    skippedDays,
}: {
    activeDays: readonly number[];
    restDays: ReadonlySet<WeekdayType>;
    skippedDays: ReadonlySet<number>;
}): DayRunType[] {
    const runs: DayRunType[] = [];
    for (const day of activeDays) {
        const last = runs.at(-1);
        if (
            last !== undefined &&
            last.endDay === previousStreakDay({ day, restDays, skippedDays })
        ) {
            last.endDay = day;
            last.length += 1;
        } else {
            runs.push({ startDay: day, endDay: day, length: 1 });
        }
    }

    return runs;
}

/**
 * The previous day that can hold a streak.
 *
 * Rest weekdays and days the zone skipped are walked over. Sixteen steps
 * cover a week of rest days and a skipped day.
 */
function previousStreakDay({
    day,
    restDays,
    skippedDays,
}: {
    day: number;
    restDays: ReadonlySet<WeekdayType>;
    skippedDays: ReadonlySet<number>;
}): number | undefined {
    if (restDays.size === 7) return undefined;

    let candidate = day - 1;
    for (let step = 0; step < 16; step += 1) {
        if (
            !skippedDays.has(candidate) &&
            !restDays.has(weekdayOfDay(candidate))
        ) {
            return candidate;
        }

        candidate -= 1;
    }

    return undefined;
}

/** A run as new dates at the start of its first and last days. */
function toStreakRun({
    run,
    clock,
}: {
    run: DayRunType | undefined;
    clock: DayClockType;
}): DateStreakRunType | undefined {
    if (run === undefined) return undefined;

    const start = dateFromInstant(clock.startOf({ day: run.startDay }));
    const end = dateFromInstant(clock.startOf({ day: run.endDay }));
    if (start === undefined || end === undefined) return undefined;

    return { length: run.length, start, end };
}

/** The longest run, and the earlier one when two share that length. */
function longestOf(runs: readonly DayRunType[]): DayRunType | undefined {
    let longest = runs[0];
    for (const run of runs) {
        if (longest !== undefined && run.length > longest.length) longest = run;
    }

    return longest;
}
