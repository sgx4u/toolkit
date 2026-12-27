import { isArgumentsObject } from "../utils/arguments.util.js";
import { readNowInput } from "../utils/date-input.util.js";
import { formatIcsText } from "../utils/ics-format.util.js";
import { resolveTimeZone } from "../utils/time-zone.util.js";
import type { IcsCalendarEventType } from "../types/ics.type.js";
import type { FormatIcsCalendarArgumentsType } from "./format-ics-calendar.type.js";

const defaultProductId = "-//sgx4u//date-time//EN";

/**
 * Writes events as RFC 5545 iCalendar text.
 *
 * The call takes the event list itself or one arguments object. The text
 * uses CRLF line endings and folds each line at 75 octets of UTF-8 without
 * splitting a character. Text is escaped, so a line break in a value cannot
 * start a new property. `DTSTAMP` is `now`. A one-off timed event is
 * written in UTC. The format holds whole seconds, so a fraction of a second
 * is dropped. An all-day event is written as days, with an exclusive
 * end. A recurring event keeps its wall time: it is written with `TZID` and
 * a `VTIMEZONE` that covers every event of its zone and the ten years after
 * the last one or after `now`. A `duration` is written as the end it gives,
 * except that a recurring event keeps one in weeks and days as a length, so
 * each occurrence ends at the same wall time. A recurring event with a
 * length in months or years gives every occurrence the length of the first,
 * because the format has no such length.
 * A recurring event whose `start` its rule does not give, such as a Wednesday
 * start with a rule for Mondays, is written as it is. RFC 5545 leaves that
 * case undefined: `listRecurrenceOccurrences` does not list the start, and a
 * calendar app may show it as one more occurrence, so pass the first
 * occurrence as `start`.
 * When clocks go back, a wall time names only the first of two equal times, so
 * a recurring event that ends at the second is written with its length.
 *
 * A `method` makes the text an invitation, as RFC 5546 describes it. A
 * `"request"` needs an `organizer` and at least one attendee, and asks the
 * attendees without a `status` for an answer. A `"cancel"` needs an
 * `organizer`, and its events are written as cancelled. A `"reply"` needs an
 * `organizer` and one attendee with the `status` that is the answer. The
 * events of these three share one `uid`: a series and its changed
 * occurrences. A cancel and a reply have no `reminder`. Raise `sequence` with
 * each update and with the cancellation.
 *
 * One event that cannot be written gives `undefined` for the whole call: an
 * empty `uid`, both `end` and `duration`, an end before the start, an
 * all-day end that is not on a later day, an address without `@`, a
 * recurrence rule that breaks RFC 5545, a recurring event that starts in the
 * second pass of an hour that the clocks repeat, a `sequence` that is not a whole
 * number from 0, an unusable date or zone, or a year
 * outside 0000 through 9999. A `method` whose events do not fit it, and an
 * unusable `now` or `timeZone` give it too.
 * Nothing throws and no input is mutated.
 *
 * @returns The calendar text, or `undefined` when an event or option cannot be written.
 * @example
 * formatIcsCalendar({
 *     events: [
 *         {
 *             uid: "standup@example.com",
 *             title: "Stand-up",
 *             start: "2026-11-26T09:00:00Z",
 *             end: "2026-11-26T09:30:00Z",
 *         },
 *     ],
 *     now: "2026-11-26T08:00:00Z",
 *     timeZone: "UTC",
 * })?.includes("DTSTART:20261126T090000Z") // true
 * @see {@link parseIcsCalendar} Reads the events of this text.
 * @see {@link formatRecurrenceRule} Writes a recurrence rule as RFC 5545 text.
 * @see {@link createCalendarLink} Returns an "add to calendar" URL for one event.
 */
export function formatIcsCalendar(
    input: readonly IcsCalendarEventType[] | FormatIcsCalendarArgumentsType,
): string | undefined {
    const {
        events,
        now,
        timeZone: timeZoneOption,
        method,
        productId = defaultProductId,
    }: FormatIcsCalendarArgumentsType = isArgumentsObject(input)
        ? input
        : { events: input };
    const timeZone = resolveTimeZone({ timeZone: timeZoneOption });
    if (timeZone === undefined) return undefined;

    const stamp = readNowInput({ now, timeZone });
    if (stamp === undefined) return undefined;

    return formatIcsText({
        events,
        now: stamp.getTime(),
        timeZone,
        productId,
        method,
    });
}
