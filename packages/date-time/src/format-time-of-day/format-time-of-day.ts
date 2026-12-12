import { rangeError } from "../utils/error.util.js";
import { assertLocale } from "../utils/locale.util.js";
import type { TimeOfDayType } from "../types/time.type.js";
import type { FormatTimeOfDayArgumentsType } from "./format-time-of-day.type.js";

/**
 * Formats a time of day in a locale.
 *
 * @returns Locale clock text, or `undefined` when `time` is not usable,
 * for example an hour of 25 or a fractional minute.
 * @throws {@link RangeError} When the precision, hour cycle, or locale is unknown.
 * @example
 * formatTimeOfDay({
 *   time: { hour: 15, minute: 30, second: 0, millisecond: 0 },
 *   locale: "en-US",
 *   hourCycle: "h23",
 * }); // "15:30"
 */
export function formatTimeOfDay({
    time,
    locale,
    precision = "minute",
    hourCycle,
}: FormatTimeOfDayArgumentsType): string | undefined {
    if (
        precision !== "minute" &&
        precision !== "second" &&
        precision !== "millisecond"
    ) {
        throw rangeError({
            functionName: "formatTimeOfDay",
            argumentName: "precision",
            requirement: `"minute", "second", or "millisecond"`,
            value: precision,
        });
    }

    if (hourCycle !== undefined && hourCycle !== "h12" && hourCycle !== "h23") {
        throw rangeError({
            functionName: "formatTimeOfDay",
            argumentName: "hourCycle",
            requirement: `"h12" or "h23"`,
            value: hourCycle,
        });
    }

    assertLocale({ locale, functionName: "formatTimeOfDay" });
    if (!isTimeOfDay(time)) return undefined;

    const instant = new Date(
        Date.UTC(
            2020,
            0,
            1,
            time.hour,
            time.minute,
            time.second,
            time.millisecond,
        ),
    );
    return new Intl.DateTimeFormat(locale, {
        timeZone: "UTC",
        hour: "numeric",
        minute: "2-digit",
        ...(precision !== "minute" ? { second: "2-digit" as const } : {}),
        ...(precision === "millisecond"
            ? { fractionalSecondDigits: 3 as const }
            : {}),
        ...(hourCycle !== undefined ? { hourCycle } : {}),
    }).format(instant);
}

function isTimeOfDay(time: unknown): time is TimeOfDayType {
    if (typeof time !== "object" || time === null) return false;

    const { hour, minute, second, millisecond } = time as Record<
        string,
        unknown
    >;
    return (
        isIntegerWithin(hour, 23) &&
        isIntegerWithin(minute, 59) &&
        isIntegerWithin(second, 59) &&
        isIntegerWithin(millisecond, 999)
    );
}

function isIntegerWithin(value: unknown, maximum: number): boolean {
    return (
        Number.isInteger(value) &&
        (value as number) >= 0 &&
        (value as number) <= maximum
    );
}
