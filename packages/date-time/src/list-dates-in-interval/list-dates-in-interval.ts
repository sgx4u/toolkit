import type { DurationType } from "../types/duration.type.js";
import type { TimeUnitType, WeekdayType } from "../types/time.type.js";
import {
    addDurationToInstant,
    endOfInstant,
    startOfInstant,
} from "../utils/arithmetic.util.js";
import { readDateInput } from "../utils/date-input.util.js";
import { clockMilliseconds, readDuration } from "../utils/duration.util.js";
import { rangeError } from "../utils/error.util.js";
import {
    readDateParts,
    resolveTimeZone,
    resolveWeekStartsOn,
} from "../utils/time-zone.util.js";
import { assertTimeUnit, isCalendarUnit } from "../utils/unit.util.js";
import { startOfCivilDay } from "../utils/wall-time.util.js";
import type { ListDatesInIntervalArgumentsType } from "./list-dates-in-interval.type.js";

const maximumResultCount = 100_000;

/**
 * Lists the dates inside an interval.
 *
 * The start is included and the end is excluded. With `alignToUnit`, the
 * first date is the first unit start at or after `start`. Steps are counted
 * from the first date, so January 31 plus months gives the last day of
 * February and then March 31.
 *
 * @returns A new array of dates, or `undefined` when `start`, `end`, or `step` is not usable or `end` is before `start`.
 * @throws {@link RangeError} When `step` does not move time forward, the result would exceed 100000 dates, `alignToUnit` is unknown, or `weekStartsOn` or `timeZone` is invalid.
 * @example
 * listDatesInInterval({ start: new Date("2026-01-01T00:00:00Z"), end: new Date("2026-01-03T00:00:00Z"), timeZone: "UTC" })?.length; // 2
 */
export function listDatesInInterval({
    start,
    end,
    step: stepInput,
    timeZone,
    weekStartsOn,
    alignToUnit,
}: ListDatesInIntervalArgumentsType): Date[] | undefined {
    const functionName = "listDatesInInterval";
    const zone = resolveTimeZone({ functionName, timeZone });
    const weekStart = resolveWeekStartsOn({ functionName, weekStartsOn });
    const unit =
        alignToUnit === undefined
            ? undefined
            : assertTimeUnit({
                  functionName,
                  value: alignToUnit,
                  argumentName: "alignToUnit",
              });
    const startInstant = readDateInput({
        functionName,
        value: start,
        timeZone: zone,
    })?.getTime();
    const endInstant = readDateInput({
        functionName,
        value: end,
        timeZone: zone,
    })?.getTime();
    const step = readDuration(stepInput ?? { days: 1 });
    if (
        startInstant === undefined ||
        endInstant === undefined ||
        endInstant < startInstant ||
        step === undefined
    ) {
        return undefined;
    }

    const anchor =
        unit === undefined
            ? startInstant
            : firstUnitStartAtOrAfter({
                  epochMilliseconds: startInstant,
                  unit,
                  timeZone: zone,
                  weekStartsOn: weekStart,
              });
    const staysOnDayStart =
        unit !== undefined &&
        isCalendarUnit(unit) &&
        clockMilliseconds(step) === 0;
    const dates: Date[] = [];
    let previous = Number.NEGATIVE_INFINITY;
    let isRepeat = false;
    for (let stepCount = 0; ; stepCount += 1) {
        const instant = instantAfterSteps({
            anchor,
            step,
            stepCount,
            timeZone: zone,
            staysOnDayStart,
        });
        // A zone that skipped a whole day repeats one instant, once.
        if (instant < previous || (instant === previous && isRepeat)) {
            throw rangeError({
                functionName,
                argumentName: "step",
                requirement: "a duration that moves time forward",
                value: step,
            });
        }

        if (!(instant < endInstant)) return dates;

        isRepeat = instant === previous;
        previous = instant;
        if (isRepeat) continue;

        if (dates.length === maximumResultCount) {
            throw rangeError({
                functionName,
                argumentName: "interval",
                requirement: "at most 100000 dates",
                value: { start, end },
            });
        }
        dates.push(new Date(instant));
    }
}

/**
 * The instant a number of steps after the first date.
 *
 * Every date is counted from `anchor`, not from the date before it. January
 * 31 plus months stays on the last day of the month, and a time that
 * daylight saving moves on one day is back on the next.
 *
 * @param staysOnDayStart - Whether to return the first instant of the day that was reached.
 */
function instantAfterSteps({
    anchor,
    step,
    stepCount,
    timeZone,
    staysOnDayStart,
}: {
    anchor: number;
    step: DurationType;
    stepCount: number;
    timeZone: string;
    staysOnDayStart: boolean;
}): number {
    const instant = Math.trunc(
        addDurationToInstant({
            functionName: "listDatesInInterval",
            epochMilliseconds: anchor,
            duration: Object.fromEntries(
                Object.entries(step).map(([field, amount]) => [
                    field,
                    amount * stepCount,
                ]),
            ),
            timeZone,
            disambiguation: "compatible",
            overflow: "constrain",
        }),
    );
    if (!staysOnDayStart) return instant;

    return startOfCivilDay({
        date: readDateParts({ epochMilliseconds: instant, timeZone }),
        timeZone,
    });
}

/**
 * @param weekStartsOn - ISO weekday that starts a week.
 * @returns The first unit start that is not before the instant.
 */
function firstUnitStartAtOrAfter(unitArguments: {
    epochMilliseconds: number;
    unit: TimeUnitType;
    timeZone: string;
    weekStartsOn: WeekdayType;
}): number {
    const functionName = "listDatesInInterval";
    const unitStart = startOfInstant({ functionName, ...unitArguments });
    if (unitStart === unitArguments.epochMilliseconds) return unitStart;

    return endOfInstant({ functionName, ...unitArguments }) + 1;
}
