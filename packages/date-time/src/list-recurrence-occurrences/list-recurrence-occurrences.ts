import { assertIntegerInRange } from "../utils/assert.util.js";
import { readDateInput } from "../utils/date-input.util.js";
import {
    occurrencesBetween,
    readRecurrenceRule,
} from "../utils/recurrence.util.js";
import type { ListRecurrenceOccurrencesArgumentsType } from "./list-recurrence-occurrences.type.js";

/**
 * Lists occurrences inside an interval.
 *
 * Occurrences are generated on the wall clock in the rule's time zone. A
 * wall time that the zone skips has no occurrence, and one that it repeats
 * is its earlier instant, except a start that falls in the later pass,
 * which is itself the first occurrence. A month or year that lacks
 * the day, such as the 31st in April or 29 February in 2027, is skipped.
 * A floating rule is evaluated in UTC. A rule with `byYearDay` expands
 * those days of the year, including negative values that count from the
 * end. `COUNT` counts the rule's own occurrences before `excludedDates`
 * remove any. `additionalDates` are not counted and a date before the start
 * of the rule is ignored. A date-only `start` or `end` is midnight in the
 * rule's zone.
 *
 * @returns The occurrences, oldest first. Returns `undefined` when the rule
 * does not follow RFC 5545, `start` or `end` is not a real date, or `end` is
 * before `start`.
 * @throws {@link RangeError} When `limit` is not an integer from 1 through 10,000,000, or more than `limit` occurrences fall in the interval.
 * @throws {@link TypeError} When `rule` is not an object.
 * @example
 * listRecurrenceOccurrences({
 *   rule: { start: new Date("2026-11-26T09:00:00Z"), frequency: "daily", count: 2 },
 *   start: new Date("2026-11-26T00:00:00Z"),
 *   end: new Date("2026-11-30T00:00:00Z"),
 * })?.length; // 2
 */
export function listRecurrenceOccurrences({
    rule,
    start,
    end,
    limit: limitInput,
}: ListRecurrenceOccurrencesArgumentsType): Date[] | undefined {
    const limit = assertIntegerInRange({
        functionName: "listRecurrenceOccurrences",
        value: limitInput === undefined ? 1000 : limitInput,
        argumentName: "limit",
        minimum: 1,
        maximum: 10_000_000,
    });

    const valid = readRecurrenceRule({
        rule,
        functionName: "listRecurrenceOccurrences",
    });
    if (valid === undefined) return undefined;

    const timeZone = valid.timeZone ?? "UTC";
    const from = readDateInput({
        functionName: "listRecurrenceOccurrences",
        value: start,
        timeZone,
    });
    const to = readDateInput({
        functionName: "listRecurrenceOccurrences",
        value: end,
        timeZone,
    });
    if (from === undefined || to === undefined || to < from) return undefined;

    return occurrencesBetween({
        functionName: "listRecurrenceOccurrences",
        rule: valid,
        start: from.getTime(),
        end: to.getTime(),
        limit,
    });
}
