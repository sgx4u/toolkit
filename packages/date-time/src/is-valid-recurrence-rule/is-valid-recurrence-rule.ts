import { parseRecurrenceText } from "../utils/recurrence.util.js";

/**
 * Reports whether text is a supported recurrence rule.
 *
 * The text is valid when it parses with the same checks as
 * `parseRecurrenceRule`. A supported rule includes a `DTSTART` line; an
 * `RRULE` line on its own gives `false`. Unsupported text gives `false`.
 * Nothing throws and no input is mutated.
 *
 * @example
 * isValidRecurrenceRule("DTSTART:20261126T090000Z\nRRULE:FREQ=DAILY") // true
 * isValidRecurrenceRule(
 *   "DTSTART:20261126T090000Z\nRRULE:FREQ=WEEKLY;BYDAY=MO",
 * ) // true
 * isValidRecurrenceRule("RRULE:FREQ=WEEKLY;BYDAY=MO") // false
 * @see {@link getNextRecurrenceOccurrence} Returns the next occurrence of a rule.
 * @see {@link listRecurrenceOccurrences} Lists occurrences inside an interval.
 * @see {@link parseRecurrenceRule} Returns the rule this function tests.
 * @see {@link getPreviousRecurrenceOccurrence} Returns the previous occurrence of a rule.
 */
export function isValidRecurrenceRule(value: string): boolean {
    return parseRecurrenceText({ value }) !== undefined;
}
