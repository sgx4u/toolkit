import { compareTimesOfDay } from "../compare-times-of-day/compare-times-of-day.js";
import { parseTimeOfDay } from "../parse-time-of-day/parse-time-of-day.js";
import type {
    TimeOfDayType,
    TimeRangeType,
    WeekdayType,
} from "../types/time.type.js";
import { assertIntegerInRange } from "./assert.util.js";
import type { ParsedRangeType } from "./civil-day.util.js";
import { rangeError, typeError } from "./error.util.js";

/**
 * Guards the business-day list.
 *
 * @param workingDays - ISO weekdays that are open.
 * @throws {@link TypeError} When `workingDays` is not an array.
 * @throws {@link RangeError} When a day is outside 1 through 7.
 */
export function assertWorkingDays({
    workingDays,
    functionName,
    parameterPath = "workingDays",
}: {
    workingDays: readonly WeekdayType[];
    functionName: string;
    parameterPath?: string | undefined;
}): readonly WeekdayType[] {
    if (!Array.isArray(workingDays)) {
        throw typeError({
            functionName,
            argumentName: parameterPath,
            requirement: "an array of ISO weekdays",
            value: workingDays,
        });
    }

    for (const [index, day] of workingDays.entries()) {
        assertIntegerInRange({
            functionName,
            value: day,
            argumentName: `${parameterPath}[${String(index)}]`,
            minimum: 1,
            maximum: 7,
        });
    }

    return workingDays;
}

/** @returns The ISO weekdays that are not working days, Monday first. */
export function weekendDaysOf(workingDays: readonly number[]): WeekdayType[] {
    return ([1, 2, 3, 4, 5, 6, 7] as const).filter(
        (weekday) => !workingDays.includes(weekday),
    );
}

/**
 * Guards working windows.
 *
 * @param businessHours - Daily windows. An empty list means the whole day.
 * @returns The same windows.
 * @throws {@link TypeError} When `businessHours` is not an array or a window is not an object.
 * @throws {@link RangeError} When a bound is not a time of day.
 */
export function assertBusinessHours({
    businessHours,
    functionName,
    parameterPath = "businessHours",
}: {
    businessHours: readonly TimeRangeType[];
    functionName: string;
    parameterPath?: string | undefined;
}): readonly TimeRangeType[] {
    readBusinessHours({ businessHours, functionName, parameterPath });

    return businessHours;
}

/**
 * Reads working windows.
 *
 * @returns The windows with their bounds parsed, in the same order.
 * @throws {@link TypeError} When `businessHours` is not an array or a window is not an object.
 * @throws {@link RangeError} When a bound is not a time of day.
 */
export function readBusinessHours({
    businessHours,
    functionName,
    parameterPath = "businessHours",
}: {
    businessHours: readonly TimeRangeType[];
    functionName: string;
    parameterPath?: string | undefined;
}): ParsedRangeType[] {
    if (!Array.isArray(businessHours)) {
        throw typeError({
            functionName,
            argumentName: parameterPath,
            requirement: "an array of time ranges",
            value: businessHours,
        });
    }

    return Array.from(businessHours, (range, index) =>
        readTimeRange({
            range,
            functionName,
            argumentName: `${parameterPath}[${String(index)}]`,
        }),
    );
}

/**
 * Reads one daily window.
 *
 * @param argumentName - The path used in an error.
 * @returns The bounds and whether the window continues past midnight.
 * @throws {@link TypeError} When `range` is not an object.
 * @throws {@link RangeError} When a bound is missing or not a time of day.
 */
export function readTimeRange({
    range,
    functionName,
    argumentName,
}: {
    range: TimeRangeType;
    functionName: string;
    argumentName: string;
}): ParsedRangeType {
    if (range === null || typeof range !== "object") {
        throw typeError({
            functionName,
            argumentName,
            requirement: "a range of HH:mm",
            value: range,
        });
    }

    const start = readBound(range.start);
    const end = readBound(range.end);
    if (start === undefined || end === undefined) {
        throw rangeError({
            functionName,
            argumentName,
            requirement: "a range of HH:mm",
            value: range,
        });
    }

    return {
        start,
        end,
        overnight: compareTimesOfDay({ first: end, second: start })! <= 0,
    };
}

/**
 * @returns The parsed time, or `undefined` when the bound is missing or not a time.
 */
function readBound(
    bound: string | TimeOfDayType | undefined,
): TimeOfDayType | undefined {
    if (typeof bound === "string") return parseTimeOfDay(bound);
    if (bound === null || typeof bound !== "object") return undefined;

    return parseTimeOfDay(formatBound(bound));
}

function formatBound(time: TimeOfDayType): string {
    return `${pad(time.hour)}:${pad(time.minute)}:${pad(time.second)}.${String(time.millisecond).padStart(3, "0")}`;
}

/**
 * @param value - A number from 0 to 59.
 * @returns Two digits.
 */
function pad(value: number): string {
    return String(value).padStart(2, "0");
}
