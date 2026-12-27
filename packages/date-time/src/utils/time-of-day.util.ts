import type { TimeOfDayType } from "../types/time.type.js";
import { millisecondOfDay } from "./gregorian.util.js";
import { arePartsInRange } from "./validated-parts.util.js";

const timeExpression =
    /^(?<hour>\d{1,2})(?::(?<minute>\d{2})(?::(?<second>\d{2})(?:\.(?<fraction>\d{1,3}))?)?)?(?:\s*(?<period>a\.?m\.?|p\.?m\.?))?$/i;

/**
 * Milliseconds since midnight for a time of day.
 *
 * @returns The count, or `undefined` when a field is not a whole number or is outside its range on a 24-hour clock.
 */
export function readTimeOfDay(time: TimeOfDayType): number | undefined {
    return arePartsInRange(time) ? millisecondOfDay(time) : undefined;
}

/**
 * A time of day from text.
 *
 * Accepted forms are `H:mm`, `HH:mm`, `HH:mm:ss`, `HH:mm:ss.SSS`, and
 * 12-hour forms with `am` or `pm`, which may leave out the minutes.
 */
export function parseTimeText(value: string): TimeOfDayType | undefined {
    const groups = timeExpression.exec(value.trim())?.groups;
    if (groups === undefined) return undefined;

    let hour = Number(groups.hour);
    // A number alone is not a time: without minutes, it needs `am` or `pm`.
    if (groups.minute === undefined && groups.period === undefined) {
        return undefined;
    }

    const minute = Number(groups.minute ?? 0);
    const second = groups.second === undefined ? 0 : Number(groups.second);
    const millisecond =
        groups.fraction === undefined
            ? 0
            : Number(groups.fraction.padEnd(3, "0"));
    if (minute > 59 || second > 59) return undefined;

    const period = groups.period?.toLowerCase().replaceAll(".", "");
    if (period === "am" || period === "pm") {
        if (hour < 1 || hour > 12) return undefined;
        if (period === "am") {
            hour = hour === 12 ? 0 : hour;
        } else {
            hour = hour === 12 ? 12 : hour + 12;
        }
    } else if (hour > 23) return undefined;

    return { hour, minute, second, millisecond };
}
