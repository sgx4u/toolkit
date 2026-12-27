import { addDuration } from "../add-duration/add-duration.js";
import { differenceInCalendarUnit } from "../difference-in-calendar-unit/difference-in-calendar-unit.js";
import { startOfUnit } from "../start-of-unit/start-of-unit.js";
import { subtractDuration } from "../subtract-duration/subtract-duration.js";
import type { IntervalType } from "../types/interval.type.js";
import { dateFromInstant } from "../utils/date-input.util.js";
import { readIntervalOrUndefined } from "../utils/interval.util.js";
import { readDateParts, resolveTimeZone } from "../utils/time-zone.util.js";
import type { GetComparisonIntervalArgumentsType } from "./get-comparison-interval.type.js";

/**
 * Returns the interval that a reporting period is compared with.
 *
 * With `"previousPeriod"`, the result ends where `interval` starts. When
 * both ends are the start of a month in `timeZone`, it steps back that many
 * calendar months: November gives October, and October through December
 * gives July through September. Otherwise, when both ends are the start of
 * a day, it steps back the same number of calendar days, so month to date,
 * 1 through 26 November, gives the 26 days before 1 November, 6 through 31
 * October. A month to date that reaches the last day of the month is a
 * whole month. Any other interval, such as the last 6 hours, steps back by
 * its elapsed time.
 *
 * With `"previousYear"`, both ends move back one calendar year on the wall
 * clock of `timeZone`, and 29 February becomes 28 February. An end at the
 * start of 29 February becomes the start of 1 March, so the result still
 * includes 28 February.
 *
 * An unusable date or zone, an empty or reversed interval, or a result that
 * would be empty or outside the `Date` range gives `undefined`. A result is
 * empty when, for example, the day before was skipped whole, as 2011-12-30
 * was in `Pacific/Apia`. The input is not mutated, and the dates are new.
 *
 * @returns The half-open interval, or `undefined`.
 * @example
 * getComparisonInterval({
 *   interval: { start: "2026-11-01", end: "2026-12-01" },
 *   compareTo: "previousPeriod",
 *   timeZone: "UTC",
 * })?.start.toISOString() // "2026-10-01T00:00:00.000Z"
 * getComparisonInterval({
 *   interval: { start: "2026-11-01", end: "2026-11-27" },
 *   compareTo: "previousPeriod",
 *   timeZone: "UTC",
 * })?.start.toISOString() // "2026-10-06T00:00:00.000Z"
 * getComparisonInterval({
 *   interval: { start: "2024-02-29", end: "2024-03-01" },
 *   compareTo: "previousYear",
 *   timeZone: "UTC",
 * })?.start.toISOString() // "2023-02-28T00:00:00.000Z"
 * @see {@link parseNaturalDateRange} Reads a reporting period from English.
 * @see {@link getFiscalYearInterval} Returns the interval of a fiscal year.
 */
export function getComparisonInterval({
    interval,
    compareTo,
    timeZone,
}: GetComparisonIntervalArgumentsType): IntervalType | undefined {
    const zone = resolveTimeZone({ timeZone });
    if (zone === undefined) return undefined;

    const read = readIntervalOrUndefined({ value: interval, timeZone: zone });
    if (read === undefined || read.start >= read.end) return undefined;

    const previous =
        compareTo === "previousYear"
            ? yearBefore({ interval: read, timeZone: zone })
            : periodBefore({ interval: read, timeZone: zone });

    return previous !== undefined && previous.start < previous.end
        ? previous
        : undefined;
}

/** Both ends one calendar year earlier. */
function yearBefore({
    interval,
    timeZone,
}: {
    interval: IntervalType;
    timeZone: string;
}): IntervalType | undefined {
    const start = moveBackOneYear({
        date: interval.start,
        isEnd: false,
        timeZone,
    });
    const end = moveBackOneYear({ date: interval.end, isEnd: true, timeZone });

    return start && end && { start, end };
}

/**
 * One end a calendar year earlier. The start of a day stays the start of a
 * day, and an end at the start of 29 February goes to 1 March.
 */
function moveBackOneYear({
    date,
    isEnd,
    timeZone,
}: {
    date: Date;
    isEnd: boolean;
    timeZone: string;
}): Date | undefined {
    const isDayStart = startsUnit({ date, unit: "day", timeZone });
    const { month, day } = readDateParts({
        epochMilliseconds: date.getTime(),
        timeZone,
    });
    const isLeapDayEnd = isEnd && isDayStart && month === 2 && day === 29;
    const from = isLeapDayEnd
        ? addDuration({ date, duration: { days: 1 }, timeZone })
        : date;
    const moved =
        from &&
        subtractDuration({ date: from, duration: { years: 1 }, timeZone });
    if (moved === undefined || !isDayStart) return moved;

    return startOfUnit({ date: moved, unit: "day", timeZone });
}

/** The period of the same size that ends where the interval starts. */
function periodBefore({
    interval: { start, end },
    timeZone,
}: {
    interval: IntervalType;
    timeZone: string;
}): IntervalType | undefined {
    const bothStart = (unit: "month" | "day") =>
        startsUnit({ date: start, unit, timeZone }) &&
        startsUnit({ date: end, unit, timeZone });
    const unit = bothStart("month")
        ? "month"
        : bothStart("day")
          ? "day"
          : undefined;
    const from =
        unit === undefined
            ? dateFromInstant(2 * start.getTime() - end.getTime())
            : unitsBefore({ start, end, unit, timeZone });

    return from && { start: from, end: new Date(start.getTime()) };
}

/** The start of the day as many months or days before `start` as the interval holds. */
function unitsBefore({
    start,
    end,
    unit,
    timeZone,
}: {
    start: Date;
    end: Date;
    unit: "month" | "day";
    timeZone: string;
}): Date | undefined {
    const count = differenceInCalendarUnit({
        later: end,
        earlier: start,
        unit,
        timeZone,
    });
    if (count === undefined) return undefined;

    const moved = subtractDuration({
        date: start,
        duration: unit === "month" ? { months: count } : { days: count },
        timeZone,
    });

    // A day whose midnight is skipped starts later than 00:00.
    return moved && startOfUnit({ date: moved, unit: "day", timeZone });
}

/** Whether `date` is the first instant of its day or month. */
function startsUnit({
    date,
    unit,
    timeZone,
}: {
    date: Date;
    unit: "month" | "day";
    timeZone: string;
}): boolean {
    return startOfUnit({ date, unit, timeZone })?.getTime() === date.getTime();
}
