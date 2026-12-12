import { typeError } from "../utils/error.util.js";
import { resolveTimeZone } from "../utils/time-zone.util.js";
import {
    instantFromWallTimeOrUndefined,
    parseCalendarText,
} from "../utils/iso.util.js";
import type { ParseISODateArgumentsType } from "./parse-iso-date.type.js";

/**
 * Parses `YYYY-MM-DD` as midnight in a time zone.
 *
 * An expanded year such as `+012345` or `-000001` is accepted. An
 * impossible day, such as February 30, or a day outside the `Date` range
 * returns `undefined`. The function does not throw for text that does
 * not match.
 *
 * @returns A new `Date`, or `undefined` when the text is not a real calendar date.
 * @throws {@link TypeError} When `value` is not a string.
 * @throws {@link RangeError} When `timeZone` is not usable.
 * @example
 * parseISODate({ value: "2026-11-26", timeZone: "Asia/Kolkata" })?.toISOString(); // "2026-11-25T18:30:00.000Z"
 */
export function parseISODate({
    value,
    timeZone,
}: ParseISODateArgumentsType): Date | undefined {
    if (typeof value !== "string") {
        throw typeError({
            functionName: "parseISODate",
            argumentName: "value",
            requirement: "a string",
            value,
        });
    }

    const zone = resolveTimeZone({
        functionName: "parseISODate",
        timeZone,
    });
    const calendar = parseCalendarText(value);
    if (calendar === undefined) return undefined;

    const instant = instantFromWallTimeOrUndefined({
        functionName: "parseISODate",
        parts: {
            ...calendar,
            hour: 0,
            minute: 0,
            second: 0,
            millisecond: 0,
        },
        timeZone: zone,
        disambiguation: "compatible",
    });
    return instant === undefined ? undefined : new Date(instant);
}
