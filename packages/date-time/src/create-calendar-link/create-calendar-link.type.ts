import type { IcsCalendarEventType } from "../types/ics.type.js";
import type { TimeZoneOptionsType } from "../types/options.type.js";

/** A calendar service that can open an "add to calendar" page. */
export type CalendarLinkProviderType =
    "google" | "outlook" | "office365" | "yahoo";

/** The fields of an iCalendar event that an "add to calendar" link can carry. */
export type CalendarLinkEventType = Pick<
    IcsCalendarEventType,
    | "title"
    | "start"
    | "end"
    | "duration"
    | "allDay"
    | "description"
    | "location"
    | "recurrence"
    | "timeZone"
>;

export type CreateCalendarLinkArgumentsType = TimeZoneOptionsType & {
    /** The event the link opens. */
    event: CalendarLinkEventType;
    /** Which calendar the link opens. */
    provider: CalendarLinkProviderType;
};
