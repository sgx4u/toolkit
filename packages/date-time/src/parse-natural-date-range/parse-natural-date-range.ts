import type { IntervalType } from "../types/interval.type.js";
import { readDateInput, resolveNow } from "../utils/date-input.util.js";
import { typeError } from "../utils/error.util.js";
import { parseEnglishRange } from "../utils/natural-language.util.js";
import { resolveTimeZone } from "../utils/time-zone.util.js";
import type { ParseNaturalDateRangeArgumentsType } from "./parse-natural-date-range.type.js";

/**
 * Parses an English date range.
 *
 * Recognized ranges include `from Monday to Wednesday`, `Dec 24-26`,
 * `this weekend`, `next week`, `last week`, and `last weekend`. A span such
 * as `Dec 30-2` whose last day is before its first is not a range. The
 * result is half-open and includes the last named day.
 *
 * @returns The interval, or `undefined` when the phrase is not a range.
 * @throws {@link TypeError} When `text` is not a string.
 * @throws {@link RangeError} When `timeZone` is invalid.
 * @example
 * parseNaturalDateRange({ text: "next week", now: "2026-11-26T12:00:00Z", timeZone: "UTC" })?.start.toISOString(); // "2026-11-30T00:00:00.000Z"
 */
export function parseNaturalDateRange({
    text,
    timeZone,
    now: nowInput,
    preferFuture = true,
}: ParseNaturalDateRangeArgumentsType): IntervalType | undefined {
    if (typeof text !== "string") {
        throw typeError({
            functionName: "parseNaturalDateRange",
            argumentName: "text",
            requirement: "a string",
            value: text,
        });
    }

    const zone = resolveTimeZone({
        functionName: "parseNaturalDateRange",
        timeZone,
    });
    const now =
        nowInput === undefined
            ? resolveNow().getTime()
            : readDateInput({
                  functionName: "parseNaturalDateRange",
                  value: nowInput,
                  timeZone: zone,
              })?.getTime();
    if (now === undefined) return undefined;

    const parsed = parseEnglishRange({
        functionName: "parseNaturalDateRange",
        text,
        now,
        timeZone: zone,
        preferFuture,
    });
    if (parsed?.end === undefined) return undefined;

    return { start: parsed.date, end: parsed.end };
}
