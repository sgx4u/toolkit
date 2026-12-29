import {
    MILLISECONDS_PER_DAY,
    MILLISECONDS_PER_CLOCK_UNIT,
    TIME_UNITS,
    UNIT_DIVISOR,
} from "../constants/time.constant.js";
import type { RoundingModeType } from "../difference-in-unit/difference-in-unit.type.js";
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
import {
    addGregorianDays,
    addGregorianMonths,
    daysInGregorianMonth,
    gregorianDayNumber,
    isRealGregorianDay,
    millisecondOfDay,
    timeOfDayFromMilliseconds,
    utcEpochMilliseconds,
} from "./gregorian.util.js";
import type { GregorianPartsType } from "./gregorian.util.js";
import { clockMilliseconds, hasCalendarUnits } from "./duration.util.js";
import {
    findWallTimeInstants,
    instantFromWallTime,
    readDateParts,
} from "./time-zone.util.js";
import { isCalendarUnit } from "./unit.util.js";
import { firstInstantAtWallTime, startOfCivilDay } from "./wall-time.util.js";

/** How far to round a value that is not on a boundary. */
type RoundModeType = "nearest" | "down" | "up";

/**
 * Replaces selected wall-clock fields, which are already in range.
 *
 * @returns The instant, or `undefined` when the day does not exist and `overflow` is `"reject"`, or `"reject"` hits a gap or overlap.
 */
export function setPartsOnInstant({
    epochMilliseconds,
    parts,
    timeZone,
    disambiguation,
    overflow,
}: {
    epochMilliseconds: number;
    parts: Partial<DatePartsInputType>;
    timeZone: string;
    disambiguation: DisambiguationType;
    overflow: OverflowType;
}): number | undefined {
    const current = readDateParts({ epochMilliseconds, timeZone });
    const year = parts.year ?? current.year;
    const month = parts.month ?? current.month;
    let day = parts.day ?? current.day;
    if (!isRealGregorianDay({ year, month, day })) {
        if (overflow === "reject") return undefined;

        day = daysInGregorianMonth({ year, month });
    }

    return instantFromWallTime({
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

/** The wall time at which the unit that holds `parts` starts. */
function alignPartsToUnitStart({
    parts,
    unit,
    weekStartsOn,
}: {
    parts: GregorianPartsType & { weekday: WeekdayType };
    unit: TimeUnitType | "decade";
    weekStartsOn: WeekdayType;
}): GregorianPartsType {
    const { year, month, day, hour, minute, second } = parts;
    const date = { year, month, day };
    const midnight = { hour: 0, minute: 0, second: 0, millisecond: 0 };
    switch (unit) {
        case "decade":
            return {
                year: Math.floor(year / 10) * 10,
                month: 1,
                day: 1,
                ...midnight,
            };
        case "year":
            return { year, month: 1, day: 1, ...midnight };
        case "quarter":
            return {
                year,
                month: Math.floor((month - 1) / 3) * 3 + 1,
                day: 1,
                ...midnight,
            };
        case "month":
            return { year, month, day: 1, ...midnight };
        case "week": {
            const daysIntoWeek = (parts.weekday - weekStartsOn + 7) % 7;

            return {
                ...addGregorianDays({ ...date, dayCount: -daysIntoWeek }),
                ...midnight,
            };
        }
        case "day":
            return { ...date, ...midnight };
        case "hour":
            return { ...date, ...midnight, hour };
        case "minute":
            return { ...date, ...midnight, hour, minute };
        default:
            return { ...date, hour, minute, second, millisecond: 0 };
    }
}

/** Whether `unit` is an hour, minute, or second, which sit inside one day. */
function isClockUnit(
    unit: TimeUnitType | "decade",
): unit is "hour" | "minute" | "second" {
    return unit === "hour" || unit === "minute" || unit === "second";
}

/**
 * Last millisecond of the hour, minute, or second that contains an instant.
 *
 * The end is found by walking the wall clock to the next multiple of the
 * unit. When the clock goes back inside the unit, the walk continues. When
 * it jumps out of the unit, or back to the start of the unit, the jump is
 * the end.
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
    const unitStart = utcEpochMilliseconds(aligned);
    const positionInUnit = (instant: number) =>
        utcEpochMilliseconds(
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
 * Moves a civil date by whole calendar units.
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
    });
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
 * Rounds an instant to a unit increment.
 *
 * `"nearest"` at the exact halfway point moves away from the earlier
 * boundary.
 */
export function roundInstant({
    unit,
    weekStartsOn,
    ...roundArguments
}: {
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
 * How many units form one rounding step.
 *
 * @returns The increment, or `undefined` when it is not a positive integer or does not divide the next larger unit.
 */
export function readIncrement({
    increment,
    unit,
}: {
    increment: number;
    unit: TimeUnitType | "decade";
}): number | undefined {
    if (!Number.isInteger(increment) || increment < 1) return undefined;

    if (unit === "decade" || unit === "year") return increment;

    const divisor = UNIT_DIVISOR[unit];
    if (divisor % increment !== 0) return undefined;

    return increment;
}

/**
 * A duration that adds back from `earlier` to `later`.
 *
 * Units run from `largestUnit` down to `smallestUnit`. Weeks are used only
 * when one of the two is `"week"`. The smallest unit is fractional when it
 * is a clock unit, so the elapsed time is exact.
 *
 * @returns Every field is counted from `earlier`, so `addDurationToInstant` returns `later`. All fields share one sign. `undefined` when `smallestUnit` is larger than `largestUnit`.
 */
export function durationBetweenInstants({
    laterEpoch,
    earlierEpoch,
    timeZone,
    largestUnit,
    smallestUnit,
}: {
    laterEpoch: number;
    earlierEpoch: number;
    timeZone: string;
    largestUnit: TimeUnitType;
    smallestUnit: TimeUnitType;
}): DurationType | undefined {
    const units = unitsBetween({ largestUnit, smallestUnit });
    if (units === undefined) return undefined;

    const duration: DurationType = {};
    for (const unit of units) {
        if (!isCalendarUnit(unit)) break;

        const { amount } = countCalendarUnits({
            laterEpoch,
            earlierEpoch,
            base: duration,
            unit,
            timeZone,
        });
        if (amount !== 0) {
            duration[durationFieldByUnit[unit]] =
                amount * calendarSteps[unit].size;
        }
    }

    const reached = addDurationToInstant({
        epochMilliseconds: earlierEpoch,
        duration,
        timeZone,
        disambiguation: "compatible",
        overflow: "constrain",
    });
    if (reached === undefined) return undefined;

    let remainder = laterEpoch - reached;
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
        return quarterIndex(later) - quarterIndex(earlier);
    }

    if (unit === "month") {
        return (later.year - earlier.year) * 12 + (later.month - earlier.month);
    }

    if (unit === "week") {
        // Counted in day numbers, so a week start that the zone skipped whole,
        // as Samoa skipped a Friday in 2011, still is seven days from the next.
        const [laterStart, earlierStart] = [later, earlier].map(
            (parts) =>
                gregorianDayNumber(parts) -
                ((parts.weekday - weekStartsOn + 7) % 7),
        ) as [number, number];

        return (laterStart - earlierStart) / 7;
    }

    return gregorianDayNumber(later) - gregorianDayNumber(earlier);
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

/**
 * Rounds on the wall clock and returns the instant that shows that time.
 *
 * The rounded wall time is reached by moving the instant by the same number
 * of milliseconds, which keeps the occurrence of a repeated hour. When a
 * clock change lies between the instant and the rounded time, the moved
 * instant shows a different wall time. Moving forward to where the clock fell
 * back, it is still the next step when that time is a whole step, as the
 * second 1:00 is after 1:59. Otherwise the rounded wall time is resolved in
 * the zone.
 *
 * @returns The rounded instant.
 */
function roundClockInstant({
    epochMilliseconds,
    unit,
    timeZone,
    increment,
    mode,
}: {
    epochMilliseconds: number;
    unit: "hour" | "minute" | "second" | "millisecond";
    timeZone: string;
    increment: number;
    mode: RoundModeType;
}): number {
    const parts = readDateParts({ epochMilliseconds, timeZone });
    const position = clockPosition({ parts, unit });
    const step = MILLISECONDS_PER_CLOCK_UNIT[unit] * increment;
    const rounded = roundToStep({ value: position, step, mode });
    const candidate = epochMilliseconds + rounded - position;
    const target = millisecondOfDay(parts) + rounded - position;
    const dayShift = Math.floor(target / MILLISECONDS_PER_DAY);
    const date = addGregorianDays({ ...parts, dayCount: dayShift });
    const targetInDay = target - dayShift * MILLISECONDS_PER_DAY;
    const shown = readDateParts({ epochMilliseconds: candidate, timeZone });
    const isTarget =
        shown.year === date.year &&
        shown.month === date.month &&
        shown.day === date.day &&
        millisecondOfDay(shown) === targetInDay;
    const isNextStep =
        candidate > epochMilliseconds &&
        shown.offsetMinutes < parts.offsetMinutes &&
        clockPosition({ parts: shown, unit }) % step === 0;
    if (isTarget || isNextStep) return candidate;

    return firstInstantAtWallTime({
        parts: { ...date, ...timeOfDayFromMilliseconds(targetInDay) },
        timeZone,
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
 * The units from `largestUnit` down to `smallestUnit`, largest first.
 *
 * @returns The units, or `undefined` when `smallestUnit` is coarser than `largestUnit`.
 */
function unitsBetween({
    largestUnit,
    smallestUnit,
}: {
    largestUnit: TimeUnitType;
    smallestUnit: TimeUnitType;
}): TimeUnitType[] | undefined {
    const largestIndex = TIME_UNITS.indexOf(largestUnit);
    const smallestIndex = TIME_UNITS.indexOf(smallestUnit);
    if (smallestIndex < largestIndex) return undefined;

    // Weeks are counted only when asked for. Quarters are counted as months,
    // except as the smallest unit, where only whole quarters count.
    const usesWeeks = largestUnit === "week" || smallestUnit === "week";

    return TIME_UNITS.slice(largestIndex, smallestIndex + 1).filter(
        (unit) =>
            (unit !== "week" || usesWeeks) &&
            (unit !== "quarter" || smallestUnit === "quarter"),
    );
}

/**
 * Whole units from `earlier` to `later`.
 *
 * Calendar units count on the wall clock, always from `earlier`, so adding
 * the count back never passes `later`. Clock units divide the elapsed
 * milliseconds. `rounding` applies to the signed count.
 *
 * @returns The signed unit count.
 */
export function differenceInInstantUnit({
    laterEpoch,
    earlierEpoch,
    unit,
    timeZone,
    rounding,
}: {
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
 * @returns The signed `amount`, the instant it `reached`, and the instant of the `next` unit, which is past `laterEpoch`.
 */
function countCalendarUnits({
    laterEpoch,
    earlierEpoch,
    base,
    unit,
    timeZone,
}: {
    laterEpoch: number;
    earlierEpoch: number;
    base: DurationType;
    unit: CalendarUnitType;
    timeZone: string;
}): { amount: number; reached: number; next: number } {
    const direction = laterEpoch < earlierEpoch ? -1 : 1;
    const { field, size } = calendarSteps[unit];
    const instantAfter = (count: number): number =>
        addDurationToInstant({
            epochMilliseconds: earlierEpoch,
            duration: {
                ...base,
                [field]: (base[field] ?? 0) + direction * count * size,
            },
            timeZone,
            disambiguation: "compatible",
            overflow: "constrain",
        }) ?? earlierEpoch;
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
export const calendarSteps: Readonly<
    Record<CalendarUnitType, { field: keyof DurationType; size: number }>
> = {
    year: { field: "years", size: 1 },
    quarter: { field: "months", size: 3 },
    month: { field: "months", size: 1 },
    week: { field: "weeks", size: 1 },
    day: { field: "days", size: 1 },
};

/** A running count of quarters, so two dates can be subtracted. */
function quarterIndex({
    year,
    month,
}: {
    year: number;
    month: number;
}): number {
    return year * 4 + Math.floor((month - 1) / 3);
}

/** Milliseconds since the start of the next larger unit, such as the hour for minutes. */
function clockPosition({
    parts,
    unit,
}: {
    parts: GregorianPartsType;
    unit: "hour" | "minute" | "second" | "millisecond";
}): number {
    return (
        millisecondOfDay(parts) %
        (MILLISECONDS_PER_CLOCK_UNIT[unit] * UNIT_DIVISOR[unit])
    );
}

/** The multiple of `step` that `mode` picks. Halfway goes up. */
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

/**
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
 * @returns The instant, or `undefined` when `overflow` is `"reject"` and the day does not exist, or when `"reject"` hits a gap or overlap.
 */
export function addDurationToInstant({
    epochMilliseconds,
    duration,
    timeZone,
    disambiguation,
    overflow,
}: {
    epochMilliseconds: number;
    duration: DurationType;
    timeZone: string;
    disambiguation: DisambiguationType;
    overflow: OverflowType;
}): number | undefined {
    let instant = epochMilliseconds;
    if (hasCalendarUnits(duration)) {
        const parts = readDateParts({ epochMilliseconds, timeZone });
        const withMonths = addGregorianMonths({
            ...parts,
            monthCount: (duration.years ?? 0) * 12 + (duration.months ?? 0),
            overflow,
        });
        if (withMonths === undefined) return undefined;

        const withDays = addGregorianDays({
            ...withMonths,
            dayCount: (duration.weeks ?? 0) * 7 + (duration.days ?? 0),
        });
        const resolved = instantFromWallTime({
            parts: { ...parts, ...withDays },
            timeZone,
            disambiguation,
        });
        if (resolved === undefined) return undefined;

        instant = resolved;
    }

    return instant + clockMilliseconds(duration);
}

/**
 * Length of a duration from an instant, in milliseconds.
 *
 * A fraction of a millisecond is added afterwards, because an instant
 * cannot store it.
 */
export function elapsedMilliseconds({
    epochMilliseconds,
    duration,
    timeZone,
}: {
    epochMilliseconds: number;
    duration: DurationType;
    timeZone: string;
}): number | undefined {
    const { years = 0, months = 0, weeks = 0, days = 0 } = duration;
    const clock = clockMilliseconds(duration);
    const wholeClock = Math.trunc(clock);
    const end = addDurationToInstant({
        epochMilliseconds,
        duration: { years, months, weeks, days, milliseconds: wholeClock },
        timeZone,
        disambiguation: "compatible",
        overflow: "constrain",
    });
    if (end === undefined) return undefined;

    return end - epochMilliseconds + (clock - wholeClock);
}
