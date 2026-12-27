import type { RecurrenceRuleType } from "../types/recurrence.type.js";
import { parseRecurrenceText } from "../utils/recurrence.util.js";

/**
 * Parses an RFC 5545 recurrence.
 *
 * The text must have one `DTSTART` line, one `RRULE` line, and may have
 * `RDATE` and `EXDATE` lines. A line folded as RFC 5545 section 3.1 says,
 * with a space or a tab at the start of its continuation, is one line.
 * Numbers are plain digits, a list has no empty item, a part may appear only
 * once, and any other character gives `undefined`. `RSCALE` and `SKIP` give
 * `undefined`. A rule that RFC 5545 does not allow also gives `undefined`:
 * `COUNT` with `UNTIL`, a value out of range, a part the frequency cannot
 * take, such as `BYYEARDAY` on a daily rule, a number in `BYDAY` outside a
 * monthly or yearly rule, or `BYSETPOS` with no other `BY` part. A floating
 * start, one with no `Z` and no `TZID`, is stored as an instant and evaluated
 * in UTC. A `TZID` is kept on `timeZone` for later expansion. A start with
 * both a `TZID` and a `Z` gives `undefined`, because RFC 5545 does not allow
 * it and the text does not say whether the rule repeats in that zone or in
 * UTC; `parseIcsCalendar` reads such a start in UTC. A stamp with no `Z` and
 * no `TZID` of its own, in `UNTIL`, `RDATE`, or `EXDATE`, is read in the zone
 * of `DTSTART`, wherever its line is. An `RDATE` or `EXDATE` line may carry
 * its own `TZID` and `VALUE=DATE`. On a timed `DTSTART`, a date in `UNTIL`
 * covers that whole day, and a date in `EXDATE` excludes every occurrence on
 * that day of the series zone, kept on `excludedDates` as the instants of
 * those occurrences; more than 100,000 occurrences from the first such day to
 * the last give `undefined`. A date in `RDATE` is midnight. `VALUE=PERIOD`
 * and other parameters give `undefined`. A time zone the runtime does not
 * know gives `undefined`. Text that is not a supported recurrence gives
 * `undefined`. Nothing throws and no input is mutated.
 *
 * @returns The rule, or `undefined` when the text is not supported.
 * @example
 * parseRecurrenceRule("DTSTART:20261126T090000Z\nRRULE:FREQ=DAILY")?.frequency // "daily"
 * parseRecurrenceRule(
 *   "DTSTART:20261126T090000Z\nRRULE:FREQ=WEEKLY;INTERVAL=2;BYDAY=MO,FR",
 * )?.interval // 2
 * parseRecurrenceRule(
 *   "DTSTART:20261126T090000Z\nRRULE:FREQ=WEEKLY;INTERVAL=2;BYDAY=MO,FR",
 * )?.byWeekday // [{ weekday: 1 }, { weekday: 5 }]
 * parseRecurrenceRule(
 *   "DTSTART:20261126T090000Z\nRRULE:FREQ=DAILY;RSCALE=GREGORIAN",
 * ) // undefined
 * @see {@link formatRecurrenceRule} Writes a rule as RFC 5545 text.
 * @see {@link isValidRecurrenceRule} Reports whether text is supported.
 * @see {@link describeRecurrenceRule} Describes a rule in English.
 * @see {@link parseIcsCalendar} Reads the events of an iCalendar file.
 */
export function parseRecurrenceRule(
    value: string,
): RecurrenceRuleType | undefined {
    return parseRecurrenceText({ value });
}
