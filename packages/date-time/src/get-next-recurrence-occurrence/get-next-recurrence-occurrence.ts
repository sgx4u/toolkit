import { readDateInput, resolveNow } from "../utils/date-input.util.js";
import { typeError } from "../utils/error.util.js";
import {
    adjacentOccurrence,
    readRecurrenceRule,
} from "../utils/recurrence.util.js";
import type { GetNextRecurrenceOccurrenceArgumentsType } from "./get-next-recurrence-occurrence.type.js";

/**
 * Returns the next occurrence of a rule.
 *
 * The search starts at `now`, or at the start of the rule when that is later.
 * It covers 400 years, times the interval for a daily or longer rule, up to the
 * range of `Date`. A rule with `COUNT` is counted from its start.
 * `additionalDates` count as occurrences at any distance, and a date before the
 * start of the rule is ignored.
 *
 * @returns The occurrence, or `undefined` when the rule has none ahead, does not follow RFC 5545, or `now` is not a real date.
 * @throws {@link TypeError} When `rule` is not an object or `includeNow` is not a boolean.
 * @throws {@link RangeError} When the rule's `timeZone` is not usable.
 * @example
 * getNextRecurrenceOccurrence({
 *   rule: { start: new Date("2026-11-26T09:00:00Z"), frequency: "daily" },
 *   now: "2026-11-26T09:00:00Z",
 * })?.toISOString(); // "2026-11-27T09:00:00.000Z"
 */
export function getNextRecurrenceOccurrence({
    rule,
    now,
    includeNow = false,
}: GetNextRecurrenceOccurrenceArgumentsType): Date | undefined {
    if (typeof includeNow !== "boolean") {
        throw typeError({
            functionName: "getNextRecurrenceOccurrence",
            argumentName: "includeNow",
            requirement: "a boolean",
            value: includeNow,
        });
    }

    const valid = readRecurrenceRule({
        rule,
        functionName: "getNextRecurrenceOccurrence",
    });
    if (valid === undefined) return undefined;

    const reference =
        now === undefined
            ? resolveNow().getTime()
            : readDateInput({
                  functionName: "getNextRecurrenceOccurrence",
                  value: now,
                  timeZone: valid.timeZone ?? "UTC",
              })?.getTime();
    if (reference === undefined) return undefined;

    return adjacentOccurrence({
        functionName: "getNextRecurrenceOccurrence",
        rule: valid,
        now: reference,
        direction: 1,
        includeNow,
    });
}
