import type { TimeUnitType } from "../types/time.type.js";

/** Calendar and clock units, largest first. */
export const TIME_UNITS: readonly TimeUnitType[] = [
    "year",
    "quarter",
    "month",
    "week",
    "day",
    "hour",
    "minute",
    "second",
    "millisecond",
];

/** English weekday names, Monday first (ISO weekday 1 is index 0). */
export const WEEKDAY_NAMES: readonly string[] = [
    "Monday",
    "Tuesday",
    "Wednesday",
    "Thursday",
    "Friday",
    "Saturday",
    "Sunday",
];

/** Units that move the wall-clock date rather than the elapsed instant. */
export const CALENDAR_UNITS: readonly TimeUnitType[] = [
    "year",
    "quarter",
    "month",
    "week",
    "day",
];

/** Milliseconds in one exact clock unit. A calendar day is not in this map. */
export const MILLISECONDS_PER_CLOCK_UNIT: Readonly<
    Record<"hour" | "minute" | "second" | "millisecond", number>
> = {
    hour: 3_600_000,
    minute: 60_000,
    second: 1_000,
    millisecond: 1,
};

/**
 * Milliseconds in one exact span of 24 hours.
 * A calendar day in a time zone can be a different length.
 */
export const MILLISECONDS_PER_DAY = 86_400_000;

/**
 * How many of `unit` fit in the next larger unit.
 *
 * An increment must divide this number, so the steps line up again at every
 * larger unit. Weeks and days have no such number and round one at a time.
 * Days are 24 hours here only for that check; calendar arithmetic does not
 * assume a 24-hour day.
 */
export const UNIT_DIVISOR: Readonly<
    Record<Exclude<TimeUnitType, "year">, number>
> = {
    quarter: 4,
    month: 12,
    week: 1,
    day: 1,
    hour: 24,
    minute: 60,
    second: 60,
    millisecond: 1_000,
};
