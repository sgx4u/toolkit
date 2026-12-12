import { readDateInput, resolveNow } from "../utils/date-input.util.js";
import { typeError } from "../utils/error.util.js";
import { parseEnglishDate } from "../utils/natural-language.util.js";
import { resolveTimeZone } from "../utils/time-zone.util.js";
import type { ParseNaturalDateArgumentsType } from "./parse-natural-date.type.js";

/**
 * Parses an English date phrase.
 *
 * Recognized phrases include `now`, `today`, `tomorrow`, `yesterday`,
 * `tonight`, `next Friday`, `in 3 days`, `3 weeks ago`, `a month from now`,
 * `Dec 25`, `25 December 2026`, `2026-11-26`, and times such as `5pm`,
 * `17:30`, `noon`, and `midnight`, with or without `at`. A day that some
 * years lack, `Feb 29`, resolves to the nearest leap year in the
 * direction of `preferFuture`.
 *
 * @returns A new `Date`, or `undefined` when the phrase is not recognized or lands outside the `Date` range.
 * @throws {@link TypeError} When `text` is not a string.
 * @throws {@link RangeError} When `timeZone` is invalid.
 * @example
 * parseNaturalDate({ text: "tomorrow", now: "2026-11-26T12:00:00Z", timeZone: "UTC" })?.toISOString(); // "2026-11-27T00:00:00.000Z"
 */
export function parseNaturalDate({
    text,
    timeZone,
    now: nowInput,
    preferFuture = true,
}: ParseNaturalDateArgumentsType): Date | undefined {
    if (typeof text !== "string") {
        throw typeError({
            functionName: "parseNaturalDate",
            argumentName: "text",
            requirement: "a string",
            value: text,
        });
    }

    const zone = resolveTimeZone({
        functionName: "parseNaturalDate",
        timeZone,
    });
    const now =
        nowInput === undefined
            ? resolveNow().getTime()
            : readDateInput({
                  functionName: "parseNaturalDate",
                  value: nowInput,
                  timeZone: zone,
              })?.getTime();
    if (now === undefined) return undefined;

    return parseEnglishDate({
        functionName: "parseNaturalDate",
        text,
        now,
        timeZone: zone,
        preferFuture,
    });
}
