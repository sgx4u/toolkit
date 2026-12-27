import type { DateInputType } from "../types/date-input.type.js";
import type { IcsCalendarEventType } from "../types/ics.type.js";

/** One occurrence of a calendar event: the event with the times of this occurrence. */
export type IcsCalendarOccurrenceType = Omit<
    IcsCalendarEventType,
    "start" | "end" | "duration" | "recurrence" | "recurrenceId"
> & {
    /** The first instant of the occurrence. */
    start: Date;
    /** The exclusive end. It equals `start` for an event with no length. */
    end: Date;
    /**
     * For an occurrence of a series, the instant its rule gave it, which
     * stays the same when the occurrence is moved. Absent for a single event.
     */
    recurrenceId?: Date;
};

export type ListCalendarEventOccurrencesArgumentsType = {
    /**
     * The events, such as `parseIcsCalendar` gives them. A series and the
     * events that replace its occurrences share a `uid`.
     */
    events: readonly IcsCalendarEventType[];
    /** The inclusive start of the range. A date-only string is midnight in `timeZone`. */
    start: DateInputType;
    /** The exclusive end of the range. A date-only string is midnight in `timeZone`. */
    end: DateInputType;
    /**
     * The zone of an event that names none, and of a date-only string. Pass
     * the zone the calendar was read with.
     *
     * @defaultValue The system time zone, read on each call.
     */
    timeZone?: string;
    /**
     * The most occurrences that may be returned, from 1 through 10,000,000.
     * More than this in the range gives `undefined`.
     *
     * @defaultValue `1000`
     */
    limit?: number;
};
