import type { TimeUnitType, WeekdayType } from "../types/time.type.js";
import { endOfInstant, startOfInstant } from "../utils/arithmetic.util.js";
import { readDateInput } from "../utils/date-input.util.js";
import {
    clockMilliseconds,
    isUsableStep,
    readDuration,
} from "../utils/duration.util.js";
import { createDayClock } from "../utils/civil-day.util.js";
import { createStepper } from "../utils/interval.util.js";
import { readDateParts, resolveTimeZone } from "../utils/time-zone.util.js";
import { isCalendarUnit } from "../utils/unit.util.js";
import { startOfCivilDay } from "../utils/wall-time.util.js";
import type { ListDatesInIntervalArgumentsType } from "./list-dates-in-interval.type.js";

const maximumResultCount = 100_000;

/**
 * Lists the dates inside an interval.
 *
 * The start is included and the end is excluded. An empty interval returns
 * `[]`. With `alignToUnit`, the first date is the first unit start at or
 * after `start`; a start that already sits on the unit boundary is kept, and
 * a start that is already past it waits for the next one. Steps are counted
 * from the first date, so January 31 plus months gives the last day of
 * February and then March 31. Every date is rounded to the nearest
 * millisecond, so a step of 1.5 milliseconds gives 0, 2, 3, 5, 6. A zone that
 * skips a whole day lists that instant once. The returned `Date` objects are
 * new, and the inputs are not mutated. A bad `start` or `end`, an `end`
 * before `start`, a `step` that is not a duration, a `step` that is zero,
 * negative, or shorter than one millisecond, an unusable `timeZone`, or a
 * result longer than 100000 dates gives `undefined`.
 *
 * @example
 * listDatesInInterval({
 *     start: new Date("2026-01-01T00:00:00Z"),
 *     end: new Date("2026-01-03T00:00:00Z"),
 *     timeZone: "UTC",
 * })?.length // 2
 * @example
 * listDatesInInterval({
 *     start: new Date("2026-01-01T00:00:00Z"),
 *     end: new Date("2026-01-02T00:00:00Z"),
 *     step: { hours: 12 },
 *     timeZone: "UTC",
 * })?.map((date) => date.toISOString()) // ["2026-01-01T00:00:00.000Z", "2026-01-01T12:00:00.000Z"]
 * @example
 * listDatesInInterval({
 *     start: new Date("2026-01-01T10:00:00Z"),
 *     end: new Date("2026-01-03T00:00:00Z"),
 *     timeZone: "UTC",
 *     alignToUnit: "day",
 * })?.map((date) => date.toISOString()) // ["2026-01-02T00:00:00.000Z"]
 * @see {@link listBusinessDaysInInterval} Lists the business days inside an interval.
 * @see {@link getIntervalDuration} Returns the length of an interval.
 * @see {@link isWithinInterval} Tests an instant against an interval.
 * @see {@link splitInterval} Cuts an interval into pieces of a fixed step.
 * @see {@link bucketDatesByUnit} Groups dates into calendar buckets.
 */
export function listDatesInInterval(
    listDatesInIntervalArguments: ListDatesInIntervalArgumentsType,
): Date[] | undefined {
    const {
        start,
        end,
        step: stepInput = { days: 1 },
        timeZone,
        weekStartsOn = 1,
        alignToUnit: unit,
    } = listDatesInIntervalArguments;
    const zone = resolveTimeZone({ timeZone });
    if (zone === undefined) return undefined;

    const startInstant = readDateInput({
        value: start,
        timeZone: zone,
    })?.getTime();
    const endInstant = readDateInput({
        value: end,
        timeZone: zone,
    })?.getTime();
    const step = readDuration(stepInput);
    if (step === undefined || !isUsableStep(step)) return undefined;

    if (
        startInstant === undefined ||
        endInstant === undefined ||
        endInstant < startInstant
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
                  weekStartsOn,
              });
    const clock = createDayClock({ timeZone: zone });
    const staysOnDayStart =
        unit !== undefined &&
        isCalendarUnit(unit) &&
        clockMilliseconds(step) === 0;
    const stepTo = createStepper({
        start: anchor,
        step,
        clock,
    });
    const dates: Date[] = [];
    let previous = Number.NEGATIVE_INFINITY;
    for (let stepCount = 0; ; stepCount += 1) {
        const stepped = stepTo(stepCount);
        const instant =
            staysOnDayStart && Number.isFinite(stepped)
                ? startOfCivilDay({
                      date: readDateParts({
                          epochMilliseconds: stepped,
                          timeZone: zone,
                      }),
                      timeZone: zone,
                  })
                : stepped;

        if (!(instant < endInstant)) return dates;

        // A zone that skipped a whole day repeats one instant, once. The step
        // is at least one millisecond, so no instant can come back after that.
        if (instant === previous) continue;

        previous = instant;
        if (dates.length === maximumResultCount) return undefined;
        dates.push(new Date(instant));
    }
}

/**
 * The first unit start that is not before the instant.
 */
function firstUnitStartAtOrAfter(unitArguments: {
    epochMilliseconds: number;
    unit: TimeUnitType;
    timeZone: string;
    weekStartsOn: WeekdayType;
}): number {
    const unitStart = startOfInstant(unitArguments);
    if (unitStart === unitArguments.epochMilliseconds) return unitStart;

    return endOfInstant(unitArguments) + 1;
}
