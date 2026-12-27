import type { DateInputType } from "./date-input.type.js";
import type { DurationType } from "./duration.type.js";
import type { RecurrenceRuleType } from "./recurrence.type.js";

/** A person named on a calendar event, as an email address and an optional name. */
export type IcsPersonType = {
    /** The mailbox, written as `mailto:` in the calendar. */
    email: string;
    /** The display name, the `CN` parameter. */
    name?: string;
};

/** How an attendee is asked to take part. */
export type IcsAttendeeRoleType =
    "required" | "optional" | "chair" | "non-participant";

/** Whether an attendee has answered. */
export type IcsAttendeeStatusType =
    "needs-action" | "accepted" | "declined" | "tentative" | "delegated";

/** One attendee of a calendar event. */
export type IcsAttendeeType = IcsPersonType & {
    /**
     * The `ROLE` parameter.
     *
     * @defaultValue `"required"`
     */
    role?: IcsAttendeeRoleType;
    /**
     * The `PARTSTAT` parameter.
     *
     * @defaultValue `"needs-action"`
     */
    status?: IcsAttendeeStatusType;
};

/** A display reminder, set from the start of the event. */
export type IcsReminderType = {
    /** Whole minutes before the start. `0` is at the start, and a value below 0 is after it. */
    minutesBefore: number;
    /**
     * The alarm text.
     *
     * @defaultValue The event title, or `"Reminder"` when the event has none.
     */
    description?: string;
};

/** Whether the event is tentative, confirmed or cancelled. */
export type IcsEventStatusType = "tentative" | "confirmed" | "cancelled";

/**
 * What a calendar text is for, the `METHOD` property: `"publish"` shares
 * events, `"request"` invites the attendees or updates an invitation,
 * `"cancel"` calls the event off, and `"reply"` tells the organizer an answer.
 */
export type IcsMethodType = "publish" | "request" | "cancel" | "reply";

/**
 * One event of an iCalendar file, in the shape `formatIcsCalendar` writes
 * and `parseIcsCalendar` reads.
 *
 * `end` and `duration` cannot both be set. An all-day event uses calendar
 * days: `end` is exclusive, so an event on one day ends on the next. A
 * recurring event keeps its wall time in its zone.
 */
export type IcsCalendarEventType = {
    /** The stable identifier, the `UID` property. */
    uid: string;
    /** The `SUMMARY` property. */
    title?: string;
    /** The first instant, or the first calendar day of an all-day event. */
    start: DateInputType;
    /** The exclusive end. Without it and `duration`, a timed event has no length and an all-day event lasts one day. */
    end?: DateInputType;
    /** The length, instead of `end`. */
    duration?: DurationType;
    /**
     * Whether the event covers whole calendar days, written as `VALUE=DATE`.
     *
     * @defaultValue `false`
     */
    allDay?: boolean;
    /** The `DESCRIPTION` property. */
    description?: string;
    /** The `LOCATION` property. */
    location?: string;
    /** The `URL` property. */
    url?: string;
    /** The `STATUS` property. */
    status?: IcsEventStatusType;
    /**
     * The `SEQUENCE` property: `0` for the first invitation, and one more
     * after each change of the time, the place or the cancellation. A calendar
     * keeps the event with the highest one.
     */
    sequence?: number;
    /** The `ORGANIZER` property. */
    organizer?: IcsPersonType;
    /** The `ATTENDEE` properties, in this order. */
    attendees?: readonly IcsAttendeeType[];
    /** One display alarm, the `VALARM` component. */
    reminder?: IcsReminderType;
    /**
     * How the event repeats, the `RRULE`, `RDATE` and `EXDATE` properties. The
     * start of the event is used in place of the `start` of the rule.
     */
    recurrence?: RecurrenceRuleType;
    /**
     * The occurrence of a series with the same `uid` that this event
     * replaces, the `RECURRENCE-ID` property.
     */
    recurrenceId?: DateInputType;
    /**
     * The zone of the event: where a date without a zone is read, which days
     * an all-day event covers, and whose wall time a recurring event keeps.
     * The `timeZone` of `recurrence` goes before it.
     *
     * @defaultValue The call's `timeZone`.
     */
    timeZone?: string;
};
