import { readDateInput } from "../utils/date-input.util.js";
import { formatIcsStamp, isWallTimeOf } from "../utils/ics-date.util.js";
import { formatIcsRecurrence, readIcsEnd } from "../utils/ics-event.util.js";
import type { IcsRecurrenceType } from "../utils/ics-event.util.js";
import {
    parseFixedOffsetMinutes,
    resolveTimeZone,
} from "../utils/time-zone.util.js";
import type { CreateCalendarLinkArgumentsType } from "./create-calendar-link.type.js";

/** An event that has been checked. */
type ReadEventType = {
    title: string | undefined;
    description: string | undefined;
    location: string | undefined;
    start: number;
    end: number;
    allDay: boolean;
    timeZone: string;
    recurrence: IcsRecurrenceType | undefined;
};

/** The query parameters of a link. A parameter without a value is left out. */
type ParametersType = Readonly<Record<string, string | undefined>>;

/**
 * Returns an "add to calendar" URL for one event.
 *
 * The link opens the provider's page for a new event with the fields filled
 * in. Every value is URL-encoded, so a line break in a description is kept.
 * The links hold whole seconds, so a fraction of a second is dropped.
 *
 * Google and Outlook show the event at the same instant for everyone. Yahoo
 * has no zone in its link, so it gets the wall time of the event's zone,
 * and it opens an all-day event of several days as a timed one that runs
 * from midnight to midnight.
 *
 * Only Google can repeat an event. A link that would lose a part of the
 * event is not written: a recurrence gives `undefined` for the other
 * providers, and for Google when it has additional or excluded dates, or
 * when a timed event is in a zone that is a fixed offset other than zero,
 * which Google cannot name, or starts or ends in the second pass of an hour that the
 * clocks repeat.
 *
 * Both `end` and `duration`, an end before the start, an all-day end that is
 * not on a later day, a recurrence rule that breaks RFC 5545, an unusable
 * date or zone, or a year outside 0000 through 9999 gives `undefined`. No
 * input is mutated.
 *
 * @returns The URL, or `undefined` when the provider's link cannot hold the event.
 * @example
 * createCalendarLink({
 *     event: {
 *         title: "Stand-up",
 *         start: "2026-11-26T09:00:00Z",
 *         end: "2026-11-26T09:30:00Z",
 *     },
 *     provider: "google",
 *     timeZone: "UTC",
 * })
 * // "https://calendar.google.com/calendar/render?action=TEMPLATE&dates=20261126T090000Z%2F20261126T093000Z&text=Stand-up"
 * @see {@link formatIcsCalendar} Writes the same event as iCalendar text.
 * @see {@link formatRecurrenceRule} Writes a recurrence rule as RFC 5545 text.
 */
export function createCalendarLink(
    createCalendarLinkArguments: CreateCalendarLinkArgumentsType,
): string | undefined {
    const { provider } = createCalendarLinkArguments;
    const event = readEvent(createCalendarLinkArguments);
    if (event === undefined) return undefined;
    if (provider === "google") return googleLink(event);
    if (event.recurrence !== undefined) return undefined;

    if (provider === "yahoo") return yahooLink(event);

    return outlookLink({
        event,
        host:
            provider === "outlook" ? "outlook.live.com" : "outlook.office.com",
    });
}

/** Reads the event, or gives `undefined` when a field cannot be used. */
function readEvent({
    event,
    timeZone,
}: CreateCalendarLinkArgumentsType): ReadEventType | undefined {
    const zone = resolveTimeZone({
        timeZone: event.recurrence?.timeZone ?? event.timeZone ?? timeZone,
    });
    if (zone === undefined) return undefined;

    const allDay = event.allDay === true;
    const start = readDateInput({
        value: event.start,
        timeZone: zone,
    })?.getTime();
    if (start === undefined) return undefined;

    const shared = { start, allDay, timeZone: zone };
    const end = readIcsEnd({ event, ...shared });
    if (end === undefined) return undefined;

    const recurrence =
        event.recurrence &&
        formatIcsRecurrence({ recurrence: event.recurrence, ...shared });
    if (event.recurrence !== undefined && recurrence === undefined) {
        return undefined;
    }

    const { title, description, location } = event;

    return { title, description, location, end, recurrence, ...shared };
}

/** Writes a Google Calendar link. */
function googleLink(event: ReadEventType): string | undefined {
    const { allDay, recurrence, timeZone } = event;
    if (
        recurrence !== undefined &&
        recurrence.additionalDates.length + recurrence.excludedDates.length > 0
    ) {
        return undefined;
    }

    // Google ignores a zone it cannot name and reads the times in the zone of
    // the viewer, so a fixed offset is written as UTC. A recurring event needs
    // the zone, because the zone decides the weekday it repeats on.
    const offset = parseFixedOffsetMinutes(timeZone);
    const zone = offset === 0 ? "UTC" : timeZone;
    if (recurrence !== undefined && !allDay && (offset ?? 0) !== 0) {
        return undefined;
    }

    // A wall time cannot name the second pass of an hour the clocks repeat. A
    // one-off event is then written in UTC, but a series has no other form.
    const isReadBack = [event.start, event.end].every((instant) =>
        isWallTimeOf({ instant, timeZone: zone }),
    );
    if (recurrence !== undefined && !allDay && !isReadBack) return undefined;

    const isWallTime =
        !allDay &&
        (recurrence !== undefined ||
            (offset === undefined && zone !== "UTC" && isReadBack));
    const dates = writeSpan({
        event,
        timeZone: allDay || isWallTime ? zone : "UTC",
    });
    if (dates === undefined) return undefined;

    const suffix = allDay || isWallTime ? "" : "Z";

    return writeLink({
        page: "https://calendar.google.com/calendar/render",
        parameters: {
            action: "TEMPLATE",
            dates: `${dates.start}${suffix}/${dates.end}${suffix}`,
            ctz: isWallTime ? zone : undefined,
            recur: recurrence?.line,
            text: event.title,
            details: event.description,
            location: event.location,
        },
    });
}

/** Writes a Yahoo Calendar link. */
function yahooLink(event: ReadEventType): string | undefined {
    const { allDay, start, timeZone } = event;
    const dates = writeSpan({ event, timeZone });
    if (dates === undefined) return undefined;

    // Yahoo marks only one day as all-day, and ignores the mark next to `ET`.
    const nextDay = readIcsEnd({ event: {}, start, allDay, timeZone });
    const isOneDay =
        allDay &&
        nextDay !== undefined &&
        writeSpan({ event: { ...event, end: nextDay }, timeZone })?.end ===
            dates.end;

    return writeLink({
        page: "https://calendar.yahoo.com/",
        parameters: {
            v: "60",
            ST: dates.start,
            ET: isOneDay ? undefined : dates.end,
            DUR: isOneDay ? "allday" : undefined,
            TITLE: event.title,
            DESC: event.description,
            in_loc: event.location,
        },
    });
}

/** Writes an Outlook.com or Microsoft 365 link. */
function outlookLink({
    event,
    host,
}: {
    event: ReadEventType;
    host: string;
}): string | undefined {
    const { allDay } = event;
    const dates = writeSpan({
        event,
        timeZone: allDay ? event.timeZone : "UTC",
    });
    if (dates === undefined) return undefined;

    return writeLink({
        page: `https://${host}/calendar/deeplink/compose`,
        parameters: {
            path: "/calendar/action/compose",
            rru: "addevent",
            startdt: separateStamp(dates.start),
            enddt: separateStamp(dates.end),
            allday: allDay ? "true" : undefined,
            subject: event.title,
            body: event.description,
            location: event.location,
        },
    });
}

/** Writes `20261126` as `2026-11-26`, and `20261126T090000` as `2026-11-26T09:00:00Z`. */
function separateStamp(stamp: string): string {
    return stamp
        .replace(/^(\d{4})(\d\d)(\d\d)/, "$1-$2-$3")
        .replace(/T(\d\d)(\d\d)(\d\d)$/, "T$1:$2:$3Z");
}

/** Writes the start and the end in a zone, as days for an all-day event. */
function writeSpan({
    event: { allDay, start, end },
    timeZone,
}: {
    event: ReadEventType;
    timeZone: string;
}): { start: string; end: string } | undefined {
    const startStamp = formatIcsStamp({ instant: start, timeZone });
    const endStamp = formatIcsStamp({ instant: end, timeZone });
    if (startStamp === undefined || endStamp === undefined) return undefined;

    const length = allDay ? 8 : undefined;

    return {
        start: startStamp.slice(0, length),
        end: endStamp.slice(0, length),
    };
}

/** Joins a page and the parameters that have a value. */
function writeLink({
    page,
    parameters,
}: {
    page: string;
    parameters: ParametersType;
}): string {
    // `encodeURIComponent` throws on half of a surrogate pair, such as an
    // emoji that was cut in two, so that half becomes the replacement character.
    const query = Object.entries(parameters).flatMap(([name, value]) =>
        value === undefined
            ? []
            : [
                  `${name}=${encodeURIComponent(value.replace(/\p{Cs}/gu, "\uFFFD"))}`,
              ],
    );

    return `${page}?${query.join("&")}`;
}
