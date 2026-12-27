import type {
    TimeOfDayType,
    TimeRangeType,
    WeekdayType,
} from "../types/time.type.js";
import type { ParsedRangeType } from "./civil-day.util.js";
import { parseTimeText, readTimeOfDay } from "./time-of-day.util.js";

/** The ISO weekdays that are not working days, Monday first. */
export function weekendDaysOf(workingDays: readonly number[]): WeekdayType[] {
    return ([1, 2, 3, 4, 5, 6, 7] as const).filter(
        (weekday) => !workingDays.includes(weekday),
    );
}

/**
 * Working windows with their bounds parsed, in the same order.
 *
 * @returns The windows, or `undefined` when a bound is not a time of day.
 */
export function readBusinessHours({
    businessHours,
}: {
    businessHours: readonly TimeRangeType[];
}): ParsedRangeType[] | undefined {
    const ranges: ParsedRangeType[] = [];
    for (const range of businessHours) {
        const parsed = readTimeRange({ range });
        if (parsed === undefined) return undefined;

        ranges.push(parsed);
    }

    return ranges;
}

/**
 * One daily window.
 *
 * @returns The bounds and whether the window continues past midnight, or `undefined` when a bound is not a time of day.
 */
export function readTimeRange({
    range,
}: {
    range: TimeRangeType;
}): ParsedRangeType | undefined {
    const start = readBound(range.start);
    const end = readBound(range.end);
    if (start === undefined || end === undefined) return undefined;

    const startValue = readTimeOfDay(start);
    const endValue = readTimeOfDay(end);
    if (startValue === undefined || endValue === undefined) return undefined;

    return {
        start,
        end,
        overnight: endValue <= startValue,
    };
}

/**
 * @returns The time, or `undefined` when the text of the bound is not a time.
 */
function readBound(bound: string | TimeOfDayType): TimeOfDayType | undefined {
    return typeof bound === "string" ? parseTimeText(bound) : bound;
}
