import type { RecurrenceRuleType } from "../types/recurrence.type.js";
import { readNowInput } from "../utils/date-input.util.js";
import {
    adjacentOccurrence,
    readRecurrenceRule,
} from "../utils/recurrence.util.js";
import type { GetPreviousRecurrenceOccurrenceArgumentsType } from "./get-previous-recurrence-occurrence.type.js";

/**
 * Returns the previous occurrence of a rule.
 *
 * The call takes the rule itself or one arguments object. `includeNow`
 * defaults to `false`, so an occurrence at `now` is skipped and the
 * previous one is returned. The search goes back from `now`, or from the
 * end of the rule when that is earlier. It covers 400 years, times the
 * interval for a daily, weekly, monthly or yearly rule, up to the range of
 * `Date`, so a rule such as 29 February on a Monday, which can wait 40
 * years, or a yearly rule with an interval of 500, is found. The result is
 * `undefined` when nothing in the rule falls before `now` in that range,
 * which includes the start instant itself when `includeNow` is `false`. A
 * rule that RFC 5545 does not allow, or a `now` that is not a real date,
 * also gives `undefined`. A floating rule is evaluated in UTC. The rule
 * expands the same way `listRecurrenceOccurrences` does: a month without
 * the day is skipped, a rule with `count` is counted from its start, and
 * `additionalDates` count as occurrences, however far away they are. A date
 * before the start of the rule is ignored. A rule with `bySetPosition` that
 * reads more than a million steps gives `undefined`. Nothing throws, no
 * input is mutated, and the returned date is new.
 *
 * @returns The occurrence, or `undefined` when the rule has none behind,
 * does not follow RFC 5545, or `now` is not a real date.
 * @example
 * getPreviousRecurrenceOccurrence({
 *   rule: { start: new Date("2026-11-26T09:00:00Z"), frequency: "daily" },
 *   now: "2026-11-28T09:00:00Z",
 * })?.toISOString() // "2026-11-27T09:00:00.000Z"
 * getPreviousRecurrenceOccurrence({
 *   rule: { start: new Date("2026-11-26T09:00:00Z"), frequency: "daily" },
 *   now: "2026-11-27T09:00:00Z",
 *   includeNow: true,
 * })?.toISOString() // "2026-11-27T09:00:00.000Z"
 * getPreviousRecurrenceOccurrence({
 *   rule: { start: new Date("2026-11-26T09:00:00Z"), frequency: "daily" },
 *   now: "2026-11-26T09:00:00Z",
 * }) // undefined
 * @see {@link getNextRecurrenceOccurrence} Returns the next occurrence of a rule.
 * @see {@link listRecurrenceOccurrences} Lists occurrences inside an interval.
 * @see {@link isValidRecurrenceRule} Reports whether text is a supported rule.
 */
export function getPreviousRecurrenceOccurrence(
    input: RecurrenceRuleType | GetPreviousRecurrenceOccurrenceArgumentsType,
): Date | undefined {
    const {
        rule,
        now,
        includeNow = false,
    }: GetPreviousRecurrenceOccurrenceArgumentsType = "rule" in input
        ? input
        : { rule: input };

    const valid = readRecurrenceRule({ rule });
    if (valid === undefined) return undefined;

    const reference = readNowInput({
        now,
        timeZone: valid.timeZone ?? "UTC",
    })?.getTime();
    if (reference === undefined) return undefined;

    return adjacentOccurrence({
        rule: valid,
        now: reference,
        direction: -1,
        includeNow,
    });
}
