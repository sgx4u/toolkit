import type { RecurrenceRuleType } from "../types/recurrence.type.js";
import {
    formatRecurrenceText,
    readRecurrenceRule,
} from "../utils/recurrence.util.js";

/**
 * Writes a recurrence rule as RFC 5545 text.
 *
 * The default `interval` of `1` is omitted. `RDATE` and `EXDATE` lines are
 * written when the rule has `additionalDates` or `excludedDates`, with a
 * `TZID` when the rule has a time zone. A line that holds a date in the second
 * pass of a repeated hour is written in UTC, because a local time names the
 * first pass. A rule in `UTC` writes its stamps with a `Z` and no `TZID`, as
 * RFC 5545 asks, so it reads back as a rule without a `timeZone`, which is
 * also evaluated in UTC. A fixed offset such as `+05:30` is not a `TZID`, so a
 * rule in one gives `undefined`. RFC 5545 text has no milliseconds, so those
 * of `start` and of the extra and excluded dates are dropped, and a rule that
 * starts at `09:00:00.500` is written as `09:00:00`. A date whose year in its
 * zone is outside 0000 through 9999 cannot be read back, so such a rule gives
 * `undefined`. A rule that RFC 5545 does not allow, such as an `interval` of 0
 * or a number in `byWeekday` on a weekly rule, gives `undefined`. An unusable
 * `timeZone` in the rule gives `undefined`. The `start` of a zoned rule is
 * always a local time, so a `start` in the second pass of a repeated hour
 * gives `undefined`: in `America/New_York`, `2024-11-03T05:30:00Z` writes
 * `20241103T013000` and `2024-11-03T06:30:00Z` cannot be written. Nothing
 * throws and no input is mutated.
 *
 * @returns The text, or `undefined` when `rule` does not follow RFC 5545,
 * its `timeZone` is a fixed offset, which RFC 5545 cannot name, its `start`
 * is in the second pass of a repeated hour, or a date is outside years 0000
 * through 9999.
 * @example
 * formatRecurrenceRule({
 *   start: new Date("2024-12-31T00:00:00Z"),
 *   frequency: "monthly",
 *   interval: 1,
 *   byWeekday: [{ weekday: 2, occurrence: -1 }],
 * }) // "DTSTART:20241231T000000Z\nRRULE:FREQ=MONTHLY;BYDAY=-1TU"
 * formatRecurrenceRule({
 *   start: new Date("2024-02-29T12:00:00Z"),
 *   frequency: "yearly",
 *   excludedDates: [new Date("2028-02-29T12:00:00Z")],
 * }) // "DTSTART:20240229T120000Z\nRRULE:FREQ=YEARLY\nEXDATE:20280229T120000Z"
 * formatRecurrenceRule({
 *   start: new Date("2024-11-03T05:30:00Z"),
 *   frequency: "daily",
 *   timeZone: "America/New_York",
 * }) // "DTSTART;TZID=America/New_York:20241103T013000\nRRULE:FREQ=DAILY"
 * @see {@link parseRecurrenceRule} Reads this text back into a rule.
 * @see {@link describeRecurrenceRule} Writes the rule in English.
 * @see {@link formatIcsCalendar} Writes events as iCalendar text.
 * @see {@link createCalendarLink} Returns an "add to calendar" URL for one event.
 * @see {@link parseNaturalRecurrence} Reads a repeat phrase from English.
 */
export function formatRecurrenceRule(
    rule: RecurrenceRuleType,
): string | undefined {
    const valid = readRecurrenceRule({ rule });

    return valid === undefined ? undefined : formatRecurrenceText(valid);
}
