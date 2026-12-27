import { readDateInput } from "../utils/date-input.util.js";
import { readIntegerInRange } from "../utils/integer.util.js";
import {
    occurrencesBetween,
    readRecurrenceRule,
} from "../utils/recurrence.util.js";
import type { ListRecurrenceOccurrencesArgumentsType } from "./list-recurrence-occurrences.type.js";

/**
 * Lists occurrences inside an interval.
 *
 * The window is half-open. A daily, weekly, monthly or yearly rule is
 * generated on the wall clock in the rule's time zone. A wall time that the
 * zone skips has no occurrence, and one that it repeats is its earlier
 * instant, except a start that falls in the later pass, which is itself the
 * first occurrence. An hourly, minutely or secondly rule steps in elapsed
 * time, so it keeps both passes of a repeated time. A month or year
 * that lacks the day, such as the 31st in April or 29 February in 2027, is
 * skipped. A floating rule is evaluated in UTC. A rule with `byYearDay`
 * expands those days of the year, including negative values that count from
 * the end. `COUNT` counts the rule's own occurrences before `excludedDates`
 * remove any. `additionalDates` are not counted and a date before the start
 * of the rule is ignored. A date-only `start` or `end` is midnight in the
 * rule's zone. `limit` is an integer from 1 through 10,000,000; a value
 * outside that range, or more occurrences in the window than `limit`, gives
 * `undefined`. A rule with `bySetPosition` that reads more than a million
 * steps gives `undefined`. A rule that RFC 5545 does not allow, a `start`
 * or `end` that is not a real date, or an `end` before `start`, also gives
 * `undefined`. Nothing throws, no input is mutated, and the returned dates
 * are new.
 *
 * @returns The occurrences, oldest first, or `undefined` when the rule,
 * the dates, or `limit` cannot be used.
 * @example
 * listRecurrenceOccurrences({
 *   rule: { start: new Date("2026-11-26T09:00:00Z"), frequency: "daily", count: 2 },
 *   start: new Date("2026-11-26T00:00:00Z"),
 *   end: new Date("2026-11-30T00:00:00Z"),
 * })?.map((date) => date.toISOString()) // ["2026-11-26T09:00:00.000Z", "2026-11-27T09:00:00.000Z"]
 * listRecurrenceOccurrences({
 *   rule: { start: new Date("2026-11-26T09:00:00Z"), frequency: "daily" },
 *   start: new Date("2026-11-27T00:00:00Z"),
 *   end: new Date("2026-11-28T00:00:00Z"),
 *   limit: 10,
 * })?.length // 1
 * listRecurrenceOccurrences({
 *   rule: {
 *     start: new Date("2024-01-31T00:00:00Z"),
 *     frequency: "monthly",
 *     count: 4,
 *   },
 *   start: new Date("2024-01-01T00:00:00Z"),
 *   end: new Date("2025-01-01T00:00:00Z"),
 * })?.map((date) => date.toISOString()) // ["2024-01-31T00:00:00.000Z", "2024-03-31T00:00:00.000Z", "2024-05-31T00:00:00.000Z", "2024-07-31T00:00:00.000Z"]
 * @see {@link getNextRecurrenceOccurrence} Returns the next occurrence of a rule.
 * @see {@link getPreviousRecurrenceOccurrence} Returns the previous occurrence of a rule.
 * @see {@link isValidRecurrenceRule} Reports whether text is a supported rule.
 * @see {@link describeRecurrenceRule} Describes a recurrence rule in English.
 * @see {@link listCalendarEventOccurrences} Expands calendar events.
 * @see {@link parseNaturalRecurrence} Reads a rule from English.
 */
export function listRecurrenceOccurrences(
    listRecurrenceOccurrencesArguments: ListRecurrenceOccurrencesArgumentsType,
): Date[] | undefined {
    const {
        rule,
        start,
        end,
        limit: limitInput,
    } = listRecurrenceOccurrencesArguments;
    const limit = readIntegerInRange({
        value: limitInput === undefined ? 1000 : limitInput,
        minimum: 1,
        maximum: 10_000_000,
    });
    if (limit === undefined) return undefined;

    const valid = readRecurrenceRule({ rule });
    if (valid === undefined) return undefined;

    const timeZone = valid.timeZone ?? "UTC";
    const from = readDateInput({ value: start, timeZone });
    const to = readDateInput({ value: end, timeZone });
    if (from === undefined || to === undefined || to < from) return undefined;

    return occurrencesBetween({
        rule: valid,
        start: from.getTime(),
        end: to.getTime(),
        limit,
    });
}
