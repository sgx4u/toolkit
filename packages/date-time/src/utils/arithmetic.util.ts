import {
    MILLISECONDS_PER_DAY,
    MILLISECONDS_PER_CLOCK_UNIT,
    UNIT_DIVISOR,
} from "../constants/time.constant.js";
import type { DurationType } from "../types/duration.type.js";
import type {
    DisambiguationType,
    OverflowType,
} from "../types/options.type.js";
import type {
    CalendarUnitType,
    DatePartsInputType,
    TimeUnitType,
    WeekdayType,
} from "../types/time.type.js";
import { rangeError } from "./error.util.js";
import {
    addGregorianDays,
    addGregorianMonths,
    daysInGregorianMonth,
    gregorianDayNumber,
    isRealGregorianDay,
    timeOfDayFromMilliseconds,
    utcEpochMilliseconds,
    type GregorianPartsType,
} from "./gregorian.util.js";
import { clockMilliseconds, hasCalendarUnits } from "./duration.util.js";
import {
    findWallTimeInstants,
    instantFromWallTime,
    readDateParts,
} from "./time-zone.util.js";
import { isCalendarUnit } from "./unit.util.js";
import { firstInstantAtWallTime, startOfCivilDay } from "./wall-time.util.js";

/** How far to round a value that is not on a boundary. */
export type RoundModeType = "nearest" | "down" | "up";

/** How to turn a fractional unit count into an integer. */
export type RoundingModeType = "truncate" | "floor" | "ceil" | "round";

/**
 * Replaces selected wall-clock fields.
 *
 * @param parts - Fields to replace. Omitted fields stay as they are.
 * @param overflow - What to do when the resulting day does not exist.
 * @throws {@link RangeError} When a field is out of range, the day does not exist and `overflow` is `"reject"`, or `"reject"` hits a gap or overlap.
 */
export function setPartsOnInstant({
    epochMilliseconds,
    parts,
    timeZone,
    disambiguation,
    overflow,
    functionName,
}: {
    functionName: string;
    epochMilliseconds: number;
    parts: Partial<DatePartsInputType>;
    timeZone: string;
    disambiguation: DisambiguationType;
    overflow: OverflowType;
}): number {
    const current = readDateParts({ epochMilliseconds, timeZone });
    const year = parts.year ?? current.year;
    const month = parts.month ?? current.month;
    let day = parts.day ?? current.day;
    const maximumDay = daysInGregorianMonth({ year, month });
    if (!isRealGregorianDay({ year, month, day })) {
        if (overflow === "reject" || day < 1 || month < 1 || month > 12) {
            throw new RangeError(
                `${functionName}: expected "parts" to be a real wall time, but received ${String(year)}-${String(month)}-${String(day)}.`,
            );
        }
        day = maximumDay;
    }

    return instantFromWallTime({
        functionName,
        parts: {
            year,
            month,
            day,
            hour: parts.hour ?? current.hour,
            minute: parts.minute ?? current.minute,
            second: parts.second ?? current.second,
            millisecond: parts.millisecond ?? current.millisecond,
        },
        timeZone,
        disambiguation,
    });
}

/**
 * Last millisecond of the unit that contains an instant.
 *
 * This is the last instant whose wall time is still in the unit. A clock
 * change can skip or repeat part of a unit, so an hour can last 30 or 90
 * minutes, and a day can be left for a minute and then come back.
 *
 * @param weekStartsOn - ISO weekday that starts a week.
 */
export function endOfInstant({
    epochMilliseconds,
    unit,
    timeZone,
    weekStartsOn,
}: {
    epochMilliseconds: number;
    unit: TimeUnitType | "decade";
    timeZone: string;
    weekStartsOn: WeekdayType;
}): number {
    if (unit === "millisecond") return epochMilliseconds;

    const parts = readDateParts({ epochMilliseconds, timeZone });
    const aligned = alignPartsToUnitStart({ parts, unit, weekStartsOn });
    if (isClockUnit(unit)) {
        return endOfClockUnit({ epochMilliseconds, aligned, unit, timeZone });
    }

    const next = {
        ...aligned,
        ...addCivilUnits({ date: aligned, unit, amount: 1 }),
    };
    return finalStartOfCivilDay({ date: next, timeZone }) - 1;
}

/**
 * The instant a civil day starts and the day before it is over.
 *
 * This is the first instant of the day, unless the clock then falls back
 * over midnight. The day before comes back there, and ends at the second
 * midnight.
 */
function finalStartOfCivilDay({
    date,
    timeZone,
}: {
    date: CivilDateType;
    timeZone: string;
}): number {
    const { year, month, day } = date;
    const midnight = { year, month, day, ...timeOfDayFromMilliseconds(0) };
    const { matches } = findWallTimeInstants({ parts: midnight, timeZone });
    const lastMatch = matches[matches.length - 1];
    if (matches.length > 1 && lastMatch !== undefined) {
        const before = readDateParts({
            epochMilliseconds: lastMatch - 1,
            timeZone,
        });
        if (gregorianDayNumber(before) < gregorianDayNumber(date)) {
            return lastMatch;
        }
    }

    return startOfCivilDay({ date, timeZone });
}

/**
 * Last millisecond of the hour, minute, or second that contains an instant.
 *
 * The end is found by walking the wall clock to the next multiple of the
 * unit. When the clock goes back inside the unit, the walk continues. When
 * it jumps out of the unit, or back to the start of the unit, the jump is
 * the end.
 *
 * @param aligned - Wall time at which the unit starts.
 */
function endOfClockUnit({
    epochMilliseconds,
    aligned,
    unit,
    timeZone,
}: {
    epochMilliseconds: number;
    aligned: GregorianPartsType;
    unit: "hour" | "minute" | "second";
    timeZone: string;
}): number {
    const unitMilliseconds = MILLISECONDS_PER_CLOCK_UNIT[unit];
    const unitStart = wallEpochMilliseconds(aligned);
    const positionInUnit = (instant: number) =>
        wallEpochMilliseconds(
            readDateParts({ epochMilliseconds: instant, timeZone }),
        ) - unitStart;
    const isInside = (instant: number) => {
        const position = positionInUnit(instant);
        return position >= 0 && position < unitMilliseconds;
    };

    let low = epochMilliseconds;
    let high = low + unitMilliseconds - positionInUnit(low);
    while (isInside(high) && positionInUnit(high) > 0) {
        low = high;
        high = low + unitMilliseconds - positionInUnit(low);
    }

    if (isInside(high - 1)) return high - 1;

    while (high - low > 1) {
        const middle = Math.floor((low + high) / 2);
        if (isInside(middle)) {
            low = middle;
        } else {
            high = middle;
        }
    }

    return low;
}

/**
 * Rounds an instant to a unit increment.
 *
 * `"nearest"` at the exact halfway point moves away from the earlier
 * boundary.
 *
 * @param weekStartsOn - ISO weekday that starts a week.
 * @param increment - Units in one step, checked by `assertIncrement`.
 */
export function roundInstant({
    unit,
    weekStartsOn,
    ...roundArguments
}: {
    functionName: string;
    epochMilliseconds: number;
    unit: TimeUnitType | "decade";
    timeZone: string;
    weekStartsOn: WeekdayType;
    increment: number;
    mode: RoundModeType;
}): number {
    if (unit !== "decade" && !isCalendarUnit(unit)) {
        return roundClockInstant({ ...roundArguments, unit });
    }

    return roundCalendarInstant({ ...roundArguments, unit, weekStartsOn });
}

/**
 * Checks how many units form one rounding step.
 *
 * @param unit - Any unit but a year or a decade needs an increment that divides the next larger unit.
 * @throws {@link RangeError} When `increment` is not a positive integer or does not divide the next larger unit.
 */
export function assertIncrement({
    increment,
    unit,
    functionName,
}: {
    functionName: string;
    increment: number;
    unit: TimeUnitType | "decade";
}): void {
    if (!Number.isInteger(increment) || increment < 1) {
        throw rangeError({
            functionName,
            argumentName: "increment",
            requirement: "a positive integer",
            value: increment,
        });
    }

    if (unit === "decade" || unit === "year") return;

    const divisor = UNIT_DIVISOR[unit];
    if (divisor % increment !== 0) {
        throw rangeError({
            functionName,
            argumentName: "increment",
            requirement: `a divisor of ${String(divisor)} for "${unit}"`,
            value: increment,
        });
    }
}

/**
 * A duration that adds back from `earlier` to `later`.
 *
 * Units run from `largestUnit` down to `smallestUnit`. Weeks are used only
 * when one of the two is `"week"`. The smallest unit is fractional when it
 * is a clock unit, so the elapsed time is exact.
 *
 * @param timeZone - Zone the calendar units are measured in.
 * @returns Every field is counted from `earlier`, so `addDurationToInstant` returns `later`. All fields share one sign.
 * @throws {@link RangeError} When `smallestUnit` is larger than `largestUnit`.
 */
export function durationBetweenInstants({
    laterEpoch,
    earlierEpoch,
    timeZone,
    largestUnit,
    smallestUnit,
    functionName,
}: {
    functionName: string;
    laterEpoch: number;
    earlierEpoch: number;
    timeZone: string;
    largestUnit: TimeUnitType;
    smallestUnit: TimeUnitType;
}): DurationType {
    const units = unitsBetween({ functionName, largestUnit, smallestUnit });
    const duration: DurationType = {};
    for (const unit of units) {
        if (!isCalendarUnit(unit)) break;

        const { amount } = countCalendarUnits({
            functionName,
            laterEpoch,
            earlierEpoch,
            base: duration,
            unit,
            timeZone,
        });
        if (amount !== 0) duration[durationFieldByUnit[unit]] = amount;
    }

    let remainder =
        laterEpoch -
        addDurationToInstant({
            functionName,
            epochMilliseconds: earlierEpoch,
            duration,
            timeZone,
            disambiguation: "compatible",
            overflow: "constrain",
        });
    for (const unit of units) {
        if (isCalendarUnit(unit)) continue;

        const quotient = remainder / MILLISECONDS_PER_CLOCK_UNIT[unit];
        const amount = unit === smallestUnit ? quotient : Math.trunc(quotient);
        if (amount !== 0) duration[durationFieldByUnit[unit]] = amount;
        remainder -= amount * MILLISECONDS_PER_CLOCK_UNIT[unit];
    }

    return duration;
}

/**
 * Calendar boundaries crossed between two instants.
 *
 * December 31 to January 1 is one year, even though almost no time has
 * elapsed. The result is negative when `later` is before `earlier`.
 *
 * @param unit - A calendar unit.
 * @param weekStartsOn - ISO weekday that starts a week.
 */
export function calendarBoundariesBetween({
    laterEpoch,
    earlierEpoch,
    unit,
    timeZone,
    weekStartsOn,
}: {
    laterEpoch: number;
    earlierEpoch: number;
    unit: TimeUnitType;
    timeZone: string;
    weekStartsOn: WeekdayType;
}): number {
    const later = readDateParts({ epochMilliseconds: laterEpoch, timeZone });
    const earlier = readDateParts({
        epochMilliseconds: earlierEpoch,
        timeZone,
    });
    if (unit === "year") return later.year - earlier.year;
    if (unit === "quarter") {
        return (
            quarterIndex({ year: later.year, month: later.month }) -
            quarterIndex({ year: earlier.year, month: earlier.month })
        );
    }

    if (unit === "month") {
        return (later.year - earlier.year) * 12 + (later.month - earlier.month);
    }

    if (unit === "week") {
        const laterStart = startOfInstant({
            epochMilliseconds: laterEpoch,
            unit: "week",
            timeZone,
            weekStartsOn,
        });
        const earlierStart = startOfInstant({
            epochMilliseconds: earlierEpoch,
            unit: "week",
            timeZone,
            weekStartsOn,
        });

        const laterDay = gregorianDayNumber(
            readDateParts({ epochMilliseconds: laterStart, timeZone }),
        );
        const earlierDay = gregorianDayNumber(
            readDateParts({ epochMilliseconds: earlierStart, timeZone }),
        );

        return (laterDay - earlierDay) / 7;
    }

    return gregorianDayNumber(later) - gregorianDayNumber(earlier);
}

/**
 * First instant of the civil day before or after the day that contains
 * `dayStart`.
 *
 * Adding a day to a day start that daylight saving moved to 01:00 would
 * keep the 01:00 and skip the real midnight of the next day.
 *
 * @param dayStart - Any instant of the day, usually its first.
 * @param direction - `1` for the next day, `-1` for the previous day.
 */
export function adjacentDayStart({
    dayStart,
    direction,
    timeZone,
}: {
    dayStart: number;
    direction: 1 | -1;
    timeZone: string;
}): number {
    const { year, month, day } = readDateParts({
        epochMilliseconds: dayStart,
        timeZone,
    });

    return startOfCivilDay({
        date: addGregorianDays({ year, month, day, dayCount: direction }),
        timeZone,
    });
}

const durationFieldByUnit = {
    year: "years",
    quarter: "months",
    month: "months",
    week: "weeks",
    day: "days",
    hour: "hours",
    minute: "minutes",
    second: "seconds",
    millisecond: "milliseconds",
} as const satisfies Record<TimeUnitType, keyof DurationType>;

/**
 * First millisecond of the unit that contains an instant.
 *
 * A day, week, month, quarter, year, or decade starts at the first instant
 * of its first civil day. A midnight that repeats starts at the earlier
 * occurrence, and a midnight that daylight saving removes moves forward to
 * the first instant that exists. An hour, minute, or second starts at the
 * occurrence of that wall time the instant sits in.
 *
 * @param weekStartsOn - ISO weekday that starts a week.
 */
export function startOfInstant({
    epochMilliseconds,
    unit,
    timeZone,
    weekStartsOn,
}: {
    epochMilliseconds: number;
    unit: TimeUnitType | "decade";
    timeZone: string;
    weekStartsOn: WeekdayType;
}): number {
    if (unit === "millisecond") return epochMilliseconds;

    const parts = readDateParts({ epochMilliseconds, timeZone });
    const aligned = alignPartsToUnitStart({ parts, unit, weekStartsOn });
    if (!isClockUnit(unit)) return startOfCivilDay({ date: aligned, timeZone });

    const { matches } = findWallTimeInstants({ parts: aligned, timeZone });

    return (
        matches.filter((instant) => instant <= epochMilliseconds).pop() ??
        firstInstantAtWallTime({ parts: aligned, timeZone })
    );
}

/** Whether `unit` is an hour, minute, or second, which sit inside one day. */
function isClockUnit(
    unit: TimeUnitType | "decade",
): unit is "hour" | "minute" | "second" {
    return unit === "hour" || unit === "minute" || unit === "second";
}

/**
 * Rounds on the wall clock and returns the instant that shows that time.
 *
 * The rounded wall time is reached by moving the instant by the same number
 * of milliseconds, which keeps the occurrence of a repeated hour. When a
 * clock change lies between the instant and the rounded time, the moved
 * instant shows a different wall time, so the rounded wall time is resolved
 * in the zone instead.
 *
 * @param epochMilliseconds - The instant to round.
 * @param unit - A clock unit.
 * @returns The rounded instant.
 */
function roundClockInstant({
    epochMilliseconds,
    unit,
    timeZone,
    increment,
    mode,
    functionName,
}: {
    functionName: string;
    epochMilliseconds: number;
    unit: "hour" | "minute" | "second" | "millisecond";
    timeZone: string;
    increment: number;
    mode: RoundModeType;
}): number {
    const parts = readDateParts({ epochMilliseconds, timeZone });
    const position = clockPosition({ parts, unit });
    const rounded = roundToStep({
        value: position,
        step: MILLISECONDS_PER_CLOCK_UNIT[unit] * increment,
        mode,
    });
    const candidate = epochMilliseconds + rounded - position;
    const target = wallMilliseconds(parts) + rounded - position;
    const dayShift = Math.floor(target / MILLISECONDS_PER_DAY);
    const date = addGregorianDays({ ...parts, dayCount: dayShift });
    const targetInDay = target - dayShift * MILLISECONDS_PER_DAY;
    const shown = readDateParts({ epochMilliseconds: candidate, timeZone });
    if (
        shown.year === date.year &&
        shown.month === date.month &&
        shown.day === date.day &&
        wallMilliseconds(shown) === targetInDay
    ) {
        return candidate;
    }

    return instantFromWallTime({
        functionName,
        parts: {
            ...date,
            ...timeOfDayFromMilliseconds(targetInDay),
        },
        timeZone,
        disambiguation: "compatible",
    });
}

/**
 * Rounds to a grid of whole calendar units.
 *
 * Years and decades are counted from year 0, and quarters and months from
 * the start of the year. A week or a day is its own grid.
 *
 * Each grid line is the first instant of a civil day, so a midnight that
 * daylight saving moves does not move the grid with it. When the clock falls
 * back over midnight, the upper line is the second midnight, so rounding up
 * never returns an earlier instant.
 *
 * @param epochMilliseconds - The instant to round.
 * @param unit - A calendar unit.
 * @param weekStartsOn - ISO weekday that starts a week.
 * @returns The rounded instant.
 */
function roundCalendarInstant({
    epochMilliseconds,
    unit,
    timeZone,
    weekStartsOn,
    increment,
    mode,
}: {
    epochMilliseconds: number;
    unit: CalendarUnitType | "decade";
    timeZone: string;
    weekStartsOn: WeekdayType;
    increment: number;
    mode: RoundModeType;
}): number {
    const parts = readDateParts({ epochMilliseconds, timeZone });
    const aligned = alignPartsToUnitStart({ parts, unit, weekStartsOn });
    const { origin, index } = calendarGridPosition({ aligned, unit });
    const gridIndex = Math.floor(index / increment) * increment;
    const lower = startOfCivilDay({
        date: addCivilUnits({ date: origin, unit, amount: gridIndex }),
        timeZone,
    });
    const upper = finalStartOfCivilDay({
        date: addCivilUnits({
            date: origin,
            unit,
            amount: gridIndex + increment,
        }),
        timeZone,
    });
    if (mode === "down") return lower;
    if (mode === "up") return epochMilliseconds === lower ? lower : upper;

    const halfway = lower + (upper - lower) / 2;
    return epochMilliseconds < halfway ? lower : upper;
}

/**
 * @param aligned - The first day of the unit.
 * @returns The day the grid starts on, and how many units after it `aligned` is.
 */
function calendarGridPosition({
    aligned,
    unit,
}: {
    aligned: CivilDateType;
    unit: CalendarUnitType | "decade";
}): { origin: CivilDateType; index: number } {
    const { year, month } = aligned;
    switch (unit) {
        case "decade":
            return {
                origin: { year: 0, month: 1, day: 1 },
                index: Math.floor(year / 10),
            };
        case "year":
            return { origin: { year: 0, month: 1, day: 1 }, index: year };
        case "quarter":
            return {
                origin: { year, month: 1, day: 1 },
                index: Math.floor((month - 1) / 3),
            };
        case "month":
            return { origin: { year, month: 1, day: 1 }, index: month - 1 };
        default:
            return { origin: aligned, index: 0 };
    }
}

type CivilDateType = { year: number; month: number; day: number };

/**
 * Moves a civil date by whole calendar units.
 *
 * @param date - The first day of a unit, so a month move keeps day 1.
 * @param amount - Units to add. Negative values move backward.
 */
function addCivilUnits({
    date,
    unit,
    amount,
}: {
    date: CivilDateType;
    unit: CalendarUnitType | "decade";
    amount: number;
}): CivilDateType {
    if (unit === "week" || unit === "day") {
        return addGregorianDays({
            ...date,
            dayCount: amount * (unit === "week" ? 7 : 1),
        });
    }

    const months = { decade: 120, year: 12, quarter: 3, month: 1 }[unit];
    return addGregorianMonths({
        ...date,
        monthCount: amount * months,
        overflow: "constrain",
        functionName: "addCivilUnits",
    });
}

/** @param weekStartsOn - ISO weekday that starts a week. */
function alignPartsToUnitStart({
    parts,
    unit,
    weekStartsOn,
}: {
    parts: {
        year: number;
        month: number;
        day: number;
        hour: number;
        minute: number;
        second: number;
        weekday: WeekdayType;
    };
    unit: TimeUnitType | "decade";
    weekStartsOn: WeekdayType;
}): GregorianPartsType {
    let year = parts.year;
    let month = parts.month;
    let day = parts.day;
    let hour = parts.hour;
    let minute = parts.minute;
    let second = parts.second;
    if (unit === "second") {
        return { year, month, day, hour, minute, second, millisecond: 0 };
    }

    if (unit === "minute") {
        return { year, month, day, hour, minute, second: 0, millisecond: 0 };
    }

    if (unit === "hour") {
        return {
            year,
            month,
            day,
            hour,
            minute: 0,
            second: 0,
            millisecond: 0,
        };
    }
    hour = 0;
    minute = 0;
    second = 0;
    if (unit === "week") {
        const distance = (parts.weekday - weekStartsOn + 7) % 7;
        const shifted = addGregorianDays({
            year,
            month,
            day,
            dayCount: -distance,
        });
        year = shifted.year;
        month = shifted.month;
        day = shifted.day;
    } else if (unit === "month") {
        day = 1;
    } else if (unit === "quarter") {
        month = Math.floor((month - 1) / 3) * 3 + 1;
        day = 1;
    } else if (unit === "year") {
        month = 1;
        day = 1;
    } else if (unit === "decade") {
        year = Math.floor(year / 10) * 10;
        month = 1;
        day = 1;
    }

    return { year, month, day, hour, minute, second, millisecond: 0 };
}

/**
 * The units from `largestUnit` down to `smallestUnit`, largest first.
 *
 * @throws {@link RangeError} When `smallestUnit` is coarser than `largestUnit`.
 */
function unitsBetween({
    largestUnit,
    smallestUnit,
    functionName,
}: {
    functionName: string;
    largestUnit: TimeUnitType;
    smallestUnit: TimeUnitType;
}): TimeUnitType[] {
    const order: readonly TimeUnitType[] = [
        "year",
        "month",
        "week",
        "day",
        "hour",
        "minute",
        "second",
        "millisecond",
    ];
    const largestIndex = order.indexOf(
        largestUnit === "quarter" ? "month" : largestUnit,
    );
    const smallestIndex = order.indexOf(
        smallestUnit === "quarter" ? "month" : smallestUnit,
    );
    if (smallestIndex < largestIndex) {
        throw rangeError({
            functionName,
            argumentName: "smallestUnit",
            requirement: `a unit no larger than "${largestUnit}"`,
            value: smallestUnit,
        });
    }

    const usesWeeks = largestUnit === "week" || smallestUnit === "week";
    return order
        .slice(largestIndex, smallestIndex + 1)
        .filter((unit) => unit !== "week" || usesWeeks);
}

/**
 * Whole units from `earlier` to `later`.
 *
 * Calendar units count on the wall clock, always from `earlier`, so adding
 * the count back never passes `later`. Clock units divide the elapsed
 * milliseconds. `rounding` applies to the signed count.
 *
 * @param timeZone - Zone for a calendar unit.
 * @param rounding - How to treat the fractional unit.
 * @returns The signed unit count.
 */
export function differenceInInstantUnit({
    laterEpoch,
    earlierEpoch,
    unit,
    timeZone,
    rounding,
    functionName,
}: {
    functionName: string;
    laterEpoch: number;
    earlierEpoch: number;
    unit: TimeUnitType;
    timeZone: string;
    rounding: RoundingModeType;
}): number {
    if (!isCalendarUnit(unit)) {
        const elapsed = laterEpoch - earlierEpoch;
        const quotient = elapsed / MILLISECONDS_PER_CLOCK_UNIT[unit];
        return applyRounding({ value: quotient, rounding });
    }

    if (laterEpoch === earlierEpoch) return 0;

    const { amount, reached, next } = countCalendarUnits({
        functionName,
        laterEpoch,
        earlierEpoch,
        base: {},
        unit,
        timeZone,
    });
    const fraction = Math.abs((laterEpoch - reached) / (next - reached));
    const sign = Math.sign(laterEpoch - earlierEpoch);

    return applyRounding({
        value: sign * (Math.abs(amount) + fraction),
        rounding,
    });
}

/**
 * The most whole calendar units that fit between two instants.
 *
 * The civil dates give the highest possible count. It is one or two lower
 * when the wall time of the last unit is not reached.
 *
 * @param base - Larger units already counted from `earlierEpoch`.
 * @returns The signed `amount`, the instant it `reached`, and the instant of the `next` unit, which is past `laterEpoch`.
 */
function countCalendarUnits({
    laterEpoch,
    earlierEpoch,
    base,
    unit,
    timeZone,
    functionName,
}: {
    functionName: string;
    laterEpoch: number;
    earlierEpoch: number;
    base: DurationType;
    unit: CalendarUnitType;
    timeZone: string;
}): { amount: number; reached: number; next: number } {
    const direction = laterEpoch < earlierEpoch ? -1 : 1;
    const { field, size } = calendarSteps[unit];
    const instantAfter = (count: number) =>
        addDurationToInstant({
            functionName,
            epochMilliseconds: earlierEpoch,
            duration: {
                ...base,
                [field]: (base[field] ?? 0) + direction * count * size,
            },
            timeZone,
            disambiguation: "compatible",
            overflow: "constrain",
        });
    const isPast = (instant: number) => direction * (instant - laterEpoch) > 0;

    const boundaries = calendarBoundariesBetween({
        laterEpoch,
        earlierEpoch: instantAfter(0),
        unit,
        timeZone,
        weekStartsOn: 1,
    });
    let count = Math.max(0, direction * boundaries);
    while (count > 0 && isPast(instantAfter(count))) count -= 1;

    // The civil dates cap the count. A step into a day the zone skipped lands
    // on the next day, so it may not be past `laterEpoch` yet.
    let nextCount = count + 1;
    while (!isPast(instantAfter(nextCount))) nextCount += 1;

    return {
        amount: count === 0 ? 0 : direction * count,
        reached: instantAfter(count),
        next: instantAfter(nextCount),
    };
}

/** The duration field each calendar unit is added with. */
const calendarSteps = {
    year: { field: "years", size: 1 },
    quarter: { field: "months", size: 3 },
    month: { field: "months", size: 1 },
    week: { field: "weeks", size: 1 },
    day: { field: "days", size: 1 },
} as const satisfies Record<
    CalendarUnitType,
    { field: keyof DurationType; size: number }
>;

/** @param month - A month from 1 through 12. */
function quarterIndex({
    year,
    month,
}: {
    year: number;
    month: number;
}): number {
    return year * 4 + Math.floor((month - 1) / 3);
}

/** @param unit - The clock unit being rounded. */
function clockPosition({
    parts,
    unit,
}: {
    parts: {
        hour: number;
        minute: number;
        second: number;
        millisecond: number;
    };
    unit: "hour" | "minute" | "second" | "millisecond";
}): number {
    if (unit === "hour") {
        return (
            ((parts.hour * 60 + parts.minute) * 60 + parts.second) * 1_000 +
            parts.millisecond
        );
    }

    if (unit === "minute") {
        return (parts.minute * 60 + parts.second) * 1_000 + parts.millisecond;
    }

    if (unit === "second") return parts.second * 1_000 + parts.millisecond;

    return parts.millisecond;
}

function roundToStep({
    value,
    step,
    mode,
}: {
    value: number;
    step: number;
    mode: RoundModeType;
}): number {
    const lower = Math.floor(value / step) * step;
    const remainder = value - lower;
    if (mode === "down" || remainder === 0) return lower;
    if (mode === "up") return lower + step;
    if (remainder * 2 < step) return lower;

    return lower + step;
}

/** @returns The wall time of `parts`, read as if it were UTC. */
function wallEpochMilliseconds(parts: GregorianPartsType): number {
    return utcEpochMilliseconds({ ...parts, monthIndex: parts.month - 1 });
}

/** @returns Milliseconds since the wall-clock midnight of `parts`. */
function wallMilliseconds(parts: {
    hour: number;
    minute: number;
    second: number;
    millisecond: number;
}): number {
    return (
        ((parts.hour * 60 + parts.minute) * 60 + parts.second) * 1_000 +
        parts.millisecond
    );
}

/**
 * @param value - A signed fractional count.
 * @param rounding - How to turn it into an integer.
 * @returns The integer, never `-0`. `"round"` at a half moves away from zero.
 */
function applyRounding({
    value,
    rounding,
}: {
    value: number;
    rounding: RoundingModeType;
}): number {
    const roundingFunctions = {
        truncate: Math.trunc,
        floor: Math.floor,
        ceil: Math.ceil,
        round: (count: number) =>
            Math.sign(count) * Math.round(Math.abs(count)),
    };

    return roundingFunctions[rounding](value) + 0;
}

/**
 * Adds a duration to an instant.
 *
 * Years and months move the calendar together, then weeks and days, and
 * the result is resolved in the zone. Hours and smaller units are then
 * added as elapsed time, so a daylight-saving day does not change them.
 *
 * @param overflow - What to do when the day does not exist in the target month.
 * @throws {@link RangeError} When `overflow` is `"reject"` and the day does not exist, or when `"reject"` hits a gap or overlap.
 */
export function addDurationToInstant({
    epochMilliseconds,
    duration,
    timeZone,
    disambiguation,
    overflow,
    functionName,
}: {
    functionName: string;
    epochMilliseconds: number;
    duration: DurationType;
    timeZone: string;
    disambiguation: DisambiguationType;
    overflow: OverflowType;
}): number {
    let instant = epochMilliseconds;
    if (hasCalendarUnits(duration)) {
        const parts = readDateParts({ epochMilliseconds, timeZone });
        const withMonths = addGregorianMonths({
            functionName,
            year: parts.year,
            month: parts.month,
            day: parts.day,
            monthCount: (duration.years ?? 0) * 12 + (duration.months ?? 0),
            overflow,
        });
        const withDays = addGregorianDays({
            year: withMonths.year,
            month: withMonths.month,
            day: withMonths.day,
            dayCount: (duration.weeks ?? 0) * 7 + (duration.days ?? 0),
        });
        instant = instantFromWallTime({
            functionName,
            parts: {
                year: withDays.year,
                month: withDays.month,
                day: withDays.day,
                hour: parts.hour,
                minute: parts.minute,
                second: parts.second,
                millisecond: parts.millisecond,
            },
            timeZone,
            disambiguation,
        });
    }

    return instant + clockMilliseconds(duration);
}

/**
 * Length of a duration from an instant, in milliseconds.
 *
 * Whole milliseconds go through the calendar. A fractional millisecond is
 * added afterwards, because an instant cannot store it.
 */
export function elapsedMilliseconds({
    epochMilliseconds,
    duration,
    timeZone,
    functionName,
}: {
    functionName: string;
    epochMilliseconds: number;
    duration: DurationType;
    timeZone: string;
}): number {
    const milliseconds = duration.milliseconds ?? 0;
    const wholeMilliseconds = Math.trunc(milliseconds);
    const end = addDurationToInstant({
        functionName,
        epochMilliseconds,
        duration: { ...duration, milliseconds: wholeMilliseconds },
        timeZone,
        disambiguation: "compatible",
        overflow: "constrain",
    });

    return (
        Math.trunc(end) - epochMilliseconds + (milliseconds - wholeMilliseconds)
    );
}
