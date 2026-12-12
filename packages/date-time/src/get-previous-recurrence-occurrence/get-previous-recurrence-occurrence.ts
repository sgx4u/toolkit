import { readDateInput, resolveNow } from "../utils/date-input.util.js";
import { typeError } from "../utils/error.util.js";
import {
    adjacentOccurrence,
    readRecurrenceRule,
} from "../utils/recurrence.util.js";
import type { GetNextRecurrenceOccurrenceArgumentsType } from "../get-next-recurrence-occurrence/get-next-recurrence-occurrence.type.js";

/**
 * Returns the previous occurrence of a rule.
 *
 * The search goes back from `now`, or from the end of the rule when that is
 * earlier.
 * It covers 400 years, times the interval for a daily or longer rule, up to the
 * range of `Date`. A rule with `COUNT` is counted from its start.
 * `additionalDates` count as occurrences at any distance, and a date before the
 * start of the rule is ignored.
 *
 * @returns The occurrence, or `undefined` when the rule has none behind, does not follow RFC 5545, or `now` is not a real date.
 * @throws {@link TypeError} When `rule` is not an object or `includeNow` is not a boolean.
 * @throws {@link RangeError} When the rule's `timeZone` is not usable.
 * @example
 * getPreviousRecurrenceOccurrence({
 *   rule: { start: new Date("2026-11-26T09:00:00Z"), frequency: "daily" },
 *   now: "2026-11-28T09:00:00Z",
 * })?.toISOString(); // "2026-11-27T09:00:00.000Z"
 */
export function getPreviousRecurrenceOccurrence({
    rule,
    now,
    includeNow = false,
}: GetNextRecurrenceOccurrenceArgumentsType): Date | undefined {
    if (typeof includeNow !== "boolean") {
        throw typeError({
            functionName: "getPreviousRecurrenceOccurrence",
            argumentName: "includeNow",
            requirement: "a boolean",
            value: includeNow,
        });
    }

    const valid = readRecurrenceRule({
        rule,
        functionName: "getPreviousRecurrenceOccurrence",
    });
    if (valid === undefined) return undefined;

    const reference =
        now === undefined
            ? resolveNow().getTime()
            : readDateInput({
                  functionName: "getPreviousRecurrenceOccurrence",
                  value: now,
                  timeZone: valid.timeZone ?? "UTC",
              })?.getTime();
    if (reference === undefined) return undefined;

    return adjacentOccurrence({
        functionName: "getPreviousRecurrenceOccurrence",
        rule: valid,
        now: reference,
        direction: -1,
        includeNow,
    });
}
