import type { FoundDateType } from "../types/natural-language.type.js";
import { readDateInput, resolveNow } from "../utils/date-input.util.js";
import { typeError } from "../utils/error.util.js";
import { findEnglishDates } from "../utils/natural-language.util.js";
import { resolveTimeZone } from "../utils/time-zone.util.js";
import type { FindDatesInTextArgumentsType } from "./find-dates-in-text.type.js";

/**
 * Finds English date phrases in a longer text.
 *
 * Unrecognized text produces an empty array. A phrase must end at a word
 * boundary, and a clock belongs to it only when it is a time. Each result
 * carries the matched text, its index, and the instant, and `text` is
 * exactly `text.slice(index, index + text.length)` of the source. A range
 * also carries `end`.
 * An unusable `now` also returns `[]`.
 *
 * @throws {@link TypeError} When `text` is not a string.
 * @throws {@link RangeError} When `timeZone` is not a usable zone.
 * @example
 * findDatesInText({
 *   text: "See you tomorrow",
 *   now: "2026-11-26T12:00:00Z",
 *   timeZone: "UTC",
 * })[0]?.start.toISOString(); // "2026-11-27T00:00:00.000Z"
 */
export function findDatesInText({
    text,
    now,
    timeZone,
    preferFuture = true,
}: FindDatesInTextArgumentsType): FoundDateType[] {
    if (typeof text !== "string") {
        throw typeError({
            functionName: "findDatesInText",
            argumentName: "text",
            requirement: "a string",
            value: text,
        });
    }

    const zone = resolveTimeZone({ functionName: "findDatesInText", timeZone });
    const nowInstant =
        now === undefined
            ? resolveNow().getTime()
            : readDateInput({
                  functionName: "findDatesInText",
                  value: now,
                  timeZone: zone,
              })?.getTime();
    if (nowInstant === undefined) return [];

    return findEnglishDates({
        functionName: "findDatesInText",
        text,
        now: nowInstant,
        timeZone: zone,
        preferFuture,
    });
}
