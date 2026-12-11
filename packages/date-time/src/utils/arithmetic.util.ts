import {
    CLOCK_UNIT_DIVISOR,
    MILLISECONDS_PER_DAY,
    MILLISECONDS_PER_CLOCK_UNIT,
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
    isRealGregorianDay,
    UTCEpochMilliseconds,
} from "./gregorian.util.js";
import { clockMilliseconds, hasCalendarUnits } from "./duration.util.js";
import { instantFromWallTime, readDateParts } from "./time-zone.util.js";
import { isCalendarUnit } from "./unit.util.js";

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
        functionName: functionName,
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
 * The unit ends one millisecond before the next unit starts, so a day that
 * begins late because midnight was skipped still ends at the next midnight.
 *
 * @param weekStartsOn - ISO weekday that starts a week.
 */
export function endOfInstant({
    epochMilliseconds,
    unit,
    timeZone,
    weekStartsOn,
    functionName,
}: {
    functionName: string;
    epochMilliseconds: number;
    unit: TimeUnitType | "decade";
    timeZone: string;
    weekStartsOn: WeekdayType;
}): number {
    if (unit === "millisecond") return epochMilliseconds;

    if (isClockUnit(unit)) {
        return (
            startOfInstant({
                functionName: functionName,
                epochMilliseconds,
                unit,
                timeZone,
                weekStartsOn,
            }) +
            MILLISECONDS_PER_CLOCK_UNIT[unit] -
            1
        );
    }

    const parts = readDateParts({ epochMilliseconds, timeZone });
    const aligned = alignPartsToUnitStart({ parts, unit, weekStartsOn });
    return (
        startOfCivilDay({
            functionName: functionName,
            date: addCivilUnits({ date: aligned, unit, amount: 1 }),
            timeZone,
        }) - 1
    );
}

/**
 * Rounds an instant to a unit increment.
 *
 * Clock increments must divide the next larger unit. `"nearest"` at the
 * exact halfway point moves away from the earlier boundary.
 *
 * @param epochMilliseconds - The instant to round.
 * @param unit - The unit to round to.
 * @param weekStartsOn - ISO weekday that starts a week.
 * @param increment - A positive integer. `1` rounds to the unit itself.
 * @throws {@link RangeError} When `increment` is not a positive integer or does not divide the next clock unit.
 */
export function roundInstant({
    epochMilliseconds,
    unit,
    timeZone,
    weekStartsOn,
    increment,
    mode,
    functionName,
}: {
    functionName: string;
    epochMilliseconds: number;
    unit: TimeUnitType;
    timeZone: string;
    weekStartsOn: WeekdayType;
    increment: number;
    mode: RoundModeType;
}): number {
    if (!Number.isInteger(increment) || increment < 1) {
        throw rangeError({
            functionName,
            argumentName: "increment",
            requirement: "a positive integer",
            value: increment,
        });
    }

    if (!isCalendarUnit(unit)) {
        const divisor = CLOCK_UNIT_DIVISOR[unit];
        if (divisor % increment !== 0) {
            throw rangeError({
                functionName,
                argumentName: "increment",
                requirement: `a divisor of ${String(divisor)} for "${unit}"`,
                value: increment,
            });
        }

        return roundClockInstant({
            functionName: functionName,
            epochMilliseconds,
            unit,
            timeZone,
            increment,
            mode,
        });
    }

    return roundCalendarInstant({
        functionName: functionName,
        epochMilliseconds,
        unit,
        timeZone,
        weekStartsOn,
        increment,
        mode,
    });
}

/**
 * A duration that adds back from `earlier` to `later`.
 *
 * Units run from `largestUnit` down to `smallestUnit`. The smallest unit
 * is fractional when it is a clock unit, so the elapsed time is exact.
 *
 * @param timeZone - Zone the calendar units are measured in.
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
    const fields = durationFieldsBetween({
        functionName,
        largestUnit,
        smallestUnit,
    });
    let cursor = earlierEpoch;
    const duration: DurationType = {};
    for (const [index, fieldName] of fields.entries()) {
        const unit = unitForDurationField(fieldName);
        const isLast = index === fields.length - 1;
        if (!isLast || isCalendarUnit(unit)) {
            const whole = differenceInInstantUnit({
                functionName: functionName,
                laterEpoch,
                earlierEpoch: cursor,
                unit,
                timeZone,
                rounding: "truncate",
            });
            if (whole !== 0) {
                duration[fieldName] = whole;
                cursor = addDurationToInstant({
                    functionName: functionName,
                    epochMilliseconds: cursor,
                    duration: { [fieldName]: whole },
                    timeZone,
                    disambiguation: "compatible",
                    overflow: "constrain",
                });
            }
            continue;
        }

        const unitMilliseconds = MILLISECONDS_PER_CLOCK_UNIT[unit];
        const amount = (laterEpoch - cursor) / unitMilliseconds;
        if (amount !== 0) {
            duration[fieldName] = amount;
        }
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
    functionName,
}: {
    functionName: string;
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
            functionName: functionName,
            epochMilliseconds: laterEpoch,
            unit: "week",
            timeZone,
            weekStartsOn,
        });
        const earlierStart = startOfInstant({
            functionName: functionName,
            epochMilliseconds: earlierEpoch,
            unit: "week",
            timeZone,
            weekStartsOn,
        });

        const laterDay = civilDayNumber(
            readDateParts({ epochMilliseconds: laterStart, timeZone }),
        );
        const earlierDay = civilDayNumber(
            readDateParts({ epochMilliseconds: earlierStart, timeZone }),
        );

        return (laterDay - earlierDay) / 7;
    }

    return civilDayNumber(later) - civilDayNumber(earlier);
}

/**
 * Gregorian day index of a civil date.
 *
 * The index ignores the zone's elapsed time, so a skipped local day
 * still counts as a calendar day.
 */
function civilDayNumber(parts: {
    year: number;
    month: number;
    day: number;
}): number {
    return (
        UTCEpochMilliseconds({
            year: parts.year,
            monthIndex: parts.month - 1,
            day: parts.day,
            hour: 0,
            minute: 0,
            second: 0,
            millisecond: 0,
        }) / MILLISECONDS_PER_DAY
    );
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
    functionName,
}: {
    functionName: string;
    dayStart: number;
    direction: 1 | -1;
    timeZone: string;
}): number {
    const { year, month, day } = readDateParts({
        epochMilliseconds: dayStart,
        timeZone,
    });

    return startOfCivilDay({
        functionName: functionName,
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
    functionName,
}: {
    functionName: string;
    epochMilliseconds: number;
    unit: TimeUnitType | "decade";
    timeZone: string;
    weekStartsOn: WeekdayType;
}): number {
    if (unit === "millisecond") return epochMilliseconds;

    const parts = readDateParts({ epochMilliseconds, timeZone });
    const aligned = alignPartsToUnitStart({ parts, unit, weekStartsOn });
    if (isClockUnit(unit)) {
        return wallInstantContaining({
            functionName: functionName,
            parts: aligned,
            timeZone,
            epochMilliseconds,
        });
    }

    return startOfCivilDay({
        functionName: functionName,
        date: aligned,
        timeZone,
    });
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
        functionName: functionName,
        parts: {
            ...date,
            hour: Math.floor(targetInDay / 3_600_000),
            minute: Math.floor(targetInDay / 60_000) % 60,
            second: Math.floor(targetInDay / 1_000) % 60,
            millisecond: targetInDay % 1_000,
        },
        timeZone,
        disambiguation: "compatible",
    });
}

/**
 * Rounds to a grid of whole calendar units counted from the start of the
 * year, or from the unit itself for a week or a day.
 *
 * Each grid line is the first instant of a civil day, so a midnight that
 * daylight saving moves does not move the grid with it.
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
    functionName,
}: {
    functionName: string;
    epochMilliseconds: number;
    unit: CalendarUnitType;
    timeZone: string;
    weekStartsOn: WeekdayType;
    increment: number;
    mode: RoundModeType;
}): number {
    const parts = readDateParts({ epochMilliseconds, timeZone });
    const aligned = alignPartsToUnitStart({ parts, unit, weekStartsOn });
    const fromYearStart =
        unit === "year" || unit === "month" || unit === "quarter";
    const origin = fromYearStart ? { ...aligned, month: 1, day: 1 } : aligned;
    const index =
        unit === "month"
            ? aligned.month - 1
            : unit === "quarter"
              ? Math.floor((aligned.month - 1) / 3)
              : 0;
    const gridIndex = Math.floor(index / increment) * increment;
    const lower = startOfCivilDay({
        functionName: functionName,
        date: addCivilUnits({ date: origin, unit, amount: gridIndex }),
        timeZone,
    });
    const upper = startOfCivilDay({
        functionName: functionName,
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

/**
 * The first instant of a civil day.
 *
 * A midnight that repeats uses the earlier occurrence. A midnight that
 * daylight saving skips uses the first instant that exists.
 */
function startOfCivilDay({
    date,
    timeZone,
    functionName,
}: {
    functionName: string;
    date: CivilDateType;
    timeZone: string;
}): number {
    const parts = {
        year: date.year,
        month: date.month,
        day: date.day,
        hour: 0,
        minute: 0,
        second: 0,
        millisecond: 0,
    };
    const earlier = instantFromWallTime({
        functionName: functionName,
        parts,
        timeZone,
        disambiguation: "earlier",
    });
    const wall = readDateParts({ epochMilliseconds: earlier, timeZone });
    if (wall.day === date.day && wall.hour === 0 && wall.minute === 0) {
        return earlier;
    }

    return instantFromWallTime({
        functionName: functionName,
        parts,
        timeZone,
        disambiguation: "later",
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
}): Record<keyof DatePartsInputType, number> {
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
 * @throws {@link RangeError} When `smallestUnit` is coarser than `largestUnit`.
 */
function durationFieldsBetween({
    largestUnit,
    smallestUnit,
    functionName,
}: {
    functionName: string;
    largestUnit: TimeUnitType;
    smallestUnit: TimeUnitType;
}): (keyof DurationType)[] {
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
    if (largestIndex < 0 || smallestIndex < 0 || smallestIndex < largestIndex) {
        throw rangeError({
            functionName,
            argumentName: "smallestUnit",
            requirement: `a unit no larger than "${largestUnit}"`,
            value: smallestUnit,
        });
    }

    return order
        .slice(largestIndex, smallestIndex + 1)
        .map((unit) => durationFieldByUnit[unit]);
}

function unitForDurationField(fieldName: keyof DurationType): TimeUnitType {
    if (fieldName === "years") return "year";
    if (fieldName === "months") return "month";
    if (fieldName === "weeks") return "week";
    if (fieldName === "days") return "day";
    if (fieldName === "hours") return "hour";
    if (fieldName === "minutes") return "minute";
    if (fieldName === "seconds") return "second";

    return "millisecond";
}

/**
 * Whole units from `earlier` to `later`.
 *
 * Calendar units count on the wall clock. Clock units divide the elapsed
 * milliseconds. `rounding` applies to the leftover fraction.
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

    const sign = Math.sign(laterEpoch - earlierEpoch);
    if (sign === 0) return 0;

    const forwardLater = sign > 0 ? laterEpoch : earlierEpoch;
    const forwardEarlier = sign > 0 ? earlierEpoch : laterEpoch;
    const whole = largestFittingUnits({
        functionName: functionName,
        earlierEpoch: forwardEarlier,
        laterEpoch: forwardLater,
        unit,
        timeZone,
    });
    const cursor = addWholeUnits({
        functionName: functionName,
        epochMilliseconds: forwardEarlier,
        unit,
        amount: whole,
        timeZone,
    });
    const next = addWholeUnits({
        functionName: functionName,
        epochMilliseconds: forwardEarlier,
        unit,
        amount: whole + 1,
        timeZone,
    });
    const fraction = (forwardLater - cursor) / (next - cursor);
    const rounded = applyRounding({ value: whole + fraction, rounding });
    return sign * rounded;
}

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

/**
 * Picks the occurrence of a wall time that contains an instant.
 *
 * A repeated time has two instants. The later one is used when it is still
 * at or before the instant, which is the occurrence that instant sits in.
 * A skipped boundary has no exact instant, so the later candidate is the
 * first instant after the gap.
 */
function wallInstantContaining({
    parts,
    timeZone,
    epochMilliseconds,
    functionName,
}: {
    functionName: string;
    parts: Required<DatePartsInputType>;
    timeZone: string;
    epochMilliseconds: number;
}): number {
    const earlier = instantFromWallTime({
        functionName: functionName,
        parts,
        timeZone,
        disambiguation: "earlier",
    });
    const later = instantFromWallTime({
        functionName: functionName,
        parts,
        timeZone,
        disambiguation: "later",
    });
    return later <= epochMilliseconds ? later : earlier;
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
 * @returns The integer. `"round"` at a half moves away from zero.
 */
function applyRounding({
    value,
    rounding,
}: {
    value: number;
    rounding: RoundingModeType;
}): number {
    if (rounding === "truncate") return Math.trunc(value);
    if (rounding === "floor") return Math.floor(value);
    if (rounding === "ceil") return Math.ceil(value);

    const sign = Math.sign(value);
    const absolute = Math.abs(value);
    const whole = Math.trunc(absolute);
    if (absolute - whole < 0.5) return sign * whole;

    return sign * (whole + 1);
}

/**
 * @param laterEpoch - An instant at or after `earlierEpoch`.
 * @param timeZone - Zone for a calendar unit.
 * @returns The largest non-negative `n` such that adding `n` units does not pass `laterEpoch`.
 */
function largestFittingUnits({
    earlierEpoch,
    laterEpoch,
    unit,
    timeZone,
    functionName,
}: {
    functionName: string;
    earlierEpoch: number;
    laterEpoch: number;
    unit: CalendarUnitType;
    timeZone: string;
}): number {
    let high = 1;
    while (
        addWholeUnits({
            functionName: functionName,
            epochMilliseconds: earlierEpoch,
            unit,
            amount: high,
            timeZone,
        }) <= laterEpoch
    ) {
        if (high > 2_000_000) {
            break;
        }
        high *= 2;
    }

    let low = 0;
    while (low < high) {
        const middle = Math.floor((low + high + 1) / 2);
        if (
            addWholeUnits({
                functionName: functionName,
                epochMilliseconds: earlierEpoch,
                unit,
                amount: middle,
                timeZone,
            }) <= laterEpoch
        ) {
            low = middle;
        } else {
            high = middle - 1;
        }
    }

    return low;
}

/**
 * @param amount - A non-negative whole count.
 * @param timeZone - Zone for a calendar unit.
 */
function addWholeUnits({
    epochMilliseconds,
    unit,
    amount,
    timeZone,
    functionName,
}: {
    functionName: string;
    epochMilliseconds: number;
    unit: CalendarUnitType;
    amount: number;
    timeZone: string;
}): number {
    if (amount === 0) return epochMilliseconds;
    if (unit === "week") {
        return addDurationToInstant({
            functionName: functionName,
            epochMilliseconds,
            duration: { weeks: amount },
            timeZone,
            disambiguation: "compatible",
            overflow: "constrain",
        });
    }

    if (unit === "day") {
        return addDurationToInstant({
            functionName: functionName,
            epochMilliseconds,
            duration: { days: amount },
            timeZone,
            disambiguation: "compatible",
            overflow: "constrain",
        });
    }

    const months =
        unit === "year"
            ? amount * 12
            : unit === "quarter"
              ? amount * 3
              : amount;
    return addDurationToInstant({
        functionName: functionName,
        epochMilliseconds,
        duration: { months },
        timeZone,
        disambiguation: "compatible",
        overflow: "constrain",
    });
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
            functionName: functionName,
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
            functionName: functionName,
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
