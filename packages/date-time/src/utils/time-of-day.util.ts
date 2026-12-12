import type { TimeOfDayType } from "../types/time.type.js";
import { arePartsInRange } from "./validated-parts.util.js";

/**
 * Milliseconds since midnight for a time of day.
 *
 * @returns The count, or `undefined` when a field is missing, is not a whole number, or is outside its range on a 24-hour clock.
 */
export function readTimeOfDay(time: unknown): number | undefined {
    if (time === null || typeof time !== "object") return undefined;

    const { hour, minute, second, millisecond } = time as TimeOfDayType;
    if (
        hour === undefined ||
        minute === undefined ||
        second === undefined ||
        millisecond === undefined ||
        !arePartsInRange({ hour, minute, second, millisecond })
    ) {
        return undefined;
    }

    return ((hour * 60 + minute) * 60 + second) * 1_000 + millisecond;
}
