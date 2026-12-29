import { clockMilliseconds, hasCalendarUnits } from "./duration.util.js";
import type {
    IcsAttendeeRoleType,
    IcsAttendeeStatusType,
    IcsAttendeeType,
    IcsCalendarEventType,
    IcsEventStatusType,
    IcsMethodType,
    IcsPersonType,
    IcsReminderType,
} from "../types/ics.type.js";
import { readDateInput } from "./date-input.util.js";
import { formatIcsDates, isWallTimeOf } from "./ics-date.util.js";
import type { IcsDateFormType } from "./ics-date.util.js";
import {
    formatIcsRecurrence,
    readIcsEnd,
    readIcsSeriesTimeZones,
} from "./ics-event.util.js";
import {
    escapeIcsParameter,
    escapeIcsText,
    writeIcsLines,
} from "./ics-text.util.js";
import { formatIcsTimeZone } from "./ics-time-zone.util.js";
import { resolveTimeZone } from "./time-zone.util.js";

/** The iCalendar word of each event status. */
export const icsEventStatuses: Readonly<Record<IcsEventStatusType, string>> = {
    tentative: "TENTATIVE",
    confirmed: "CONFIRMED",
    cancelled: "CANCELLED",
};

/** The `ROLE` word of each attendee role. */
export const icsAttendeeRoles: Readonly<Record<IcsAttendeeRoleType, string>> = {
    required: "REQ-PARTICIPANT",
    optional: "OPT-PARTICIPANT",
    chair: "CHAIR",
    "non-participant": "NON-PARTICIPANT",
};

/** The `PARTSTAT` word of each attendee answer. */
export const icsAttendeeStatuses: Readonly<
    Record<IcsAttendeeStatusType, string>
> = {
    "needs-action": "NEEDS-ACTION",
    accepted: "ACCEPTED",
    declined: "DECLINED",
    tentative: "TENTATIVE",
    delegated: "DELEGATED",
};

/** An event as its lines, with its start and the zone its lines name. */
type WrittenEventType = {
    lines: string[];
    start: number;
    timeZone: string | undefined;
};

/**
 * Writes events as RFC 5545 text.
 *
 * @returns The text, or `undefined` when an event cannot be written.
 */
export function formatIcsText({
    events,
    now,
    timeZone,
    productId,
    method,
}: {
    events: readonly IcsCalendarEventType[];
    now: number;
    timeZone: string;
    productId: string;
    method: IcsMethodType | undefined;
}): string | undefined {
    if (!fitsMethod({ events, method })) return undefined;

    const stamp = formatIcsDates({
        name: "DTSTAMP",
        instants: [now],
        form: { kind: "utc", timeZone },
    });
    if (stamp === undefined) return undefined;

    const written: WrittenEventType[] = [];
    const seriesZones = readIcsSeriesTimeZones({ events, timeZone });
    for (const event of events) {
        const result = formatEvent({
            event,
            method,
            stamp,
            timeZone,
            seriesTimeZone: seriesZones.get(event.uid),
        });
        if (result === undefined) return undefined;

        written.push(result);
    }

    // One VTIMEZONE for each zone covers every event that names it.
    const startsByZone = new Map<string, number[]>();
    for (const { start, timeZone: zone } of written) {
        if (zone === undefined) continue;

        const starts = startsByZone.get(zone);
        if (starts === undefined) startsByZone.set(zone, [start]);
        else starts.push(start);
    }

    return writeIcsLines([
        "BEGIN:VCALENDAR",
        "VERSION:2.0",
        `PRODID:${escapeIcsText(productId)}`,
        "CALSCALE:GREGORIAN",
        ...(method === undefined ? [] : [`METHOD:${method.toUpperCase()}`]),
        ...[...startsByZone].flatMap(([zone, starts]) =>
            formatIcsTimeZone({
                timeZone: zone,
                from: starts.reduce((first, start) => Math.min(first, start)),
                to: starts.reduce((last, start) => Math.max(last, start), now),
            }),
        ),
        ...written.flatMap(({ lines }) => lines),
        "END:VCALENDAR",
    ]);
}

/** Whether the events hold what RFC 5546 asks of an invitation, a cancellation or an answer. */
function fitsMethod({
    events,
    method,
}: {
    events: readonly IcsCalendarEventType[];
    method: IcsMethodType | undefined;
}): boolean {
    if (method === undefined || method === "publish") return true;
    if (new Set(events.map(({ uid }) => uid)).size !== 1) return false;

    return events.every(({ organizer, attendees = [] }) => {
        if (organizer === undefined) return false;
        if (method === "request") return attendees.length > 0;
        if (method === "cancel") return true;

        const status = attendees[0]?.status ?? "needs-action";

        return attendees.length === 1 && status !== "needs-action";
    });
}

/** Writes one event, or gives `undefined` when a field cannot be written. */
function formatEvent({
    event,
    method,
    stamp,
    timeZone,
    seriesTimeZone,
}: {
    event: IcsCalendarEventType;
    method: IcsMethodType | undefined;
    stamp: string;
    timeZone: string;
    seriesTimeZone: string | undefined;
}): WrittenEventType | undefined {
    const zone = resolveTimeZone({
        timeZone: event.recurrence?.timeZone ?? event.timeZone ?? timeZone,
    });
    if (zone === undefined || event.uid === "") return undefined;

    const form: IcsDateFormType = {
        kind:
            event.allDay === true
                ? "day"
                : event.recurrence === undefined || zone === "UTC"
                  ? "utc"
                  : "local",
        timeZone: zone,
    };
    const start = readDateInput({
        value: event.start,
        timeZone: zone,
    })?.getTime();
    if (start === undefined) return undefined;
    // A series repeats at the wall time of its start, which cannot name the
    // second pass of an hour that the clocks repeat.
    if (
        form.kind === "local" &&
        !isWallTimeOf({ instant: start, timeZone: zone })
    ) {
        return undefined;
    }

    const { title, description, location, url, sequence } = event;
    const status = method === "cancel" ? "cancelled" : event.status;
    const lines = [
        "BEGIN:VEVENT",
        `UID:${escapeIcsText(event.uid)}`,
        stamp,
        formatIcsDates({ name: "DTSTART", instants: [start], form }),
        ...formatEnd({ event, start, form }),
        ...formatRecurrenceId({
            event,
            form: { ...form, timeZone: seriesTimeZone ?? zone },
        }),
        ...formatRecurrence({ event, start, form }),
        ...(title === undefined ? [] : [`SUMMARY:${escapeIcsText(title)}`]),
        ...(description === undefined
            ? []
            : [`DESCRIPTION:${escapeIcsText(description)}`]),
        ...(location === undefined
            ? []
            : [`LOCATION:${escapeIcsText(location)}`]),
        // A URL is not a TEXT value: a comma or semicolon in it stays as it is.
        ...(url === undefined ? [] : [`URL:${formatIcsUrl(url)}`]),
        ...(status === undefined ? [] : [`STATUS:${icsEventStatuses[status]}`]),
        ...(sequence === undefined
            ? []
            : [
                  Number.isInteger(sequence) && sequence >= 0
                      ? `SEQUENCE:${sequence}`
                      : undefined,
              ]),
        ...(event.organizer === undefined
            ? []
            : [formatPerson({ name: "ORGANIZER", person: event.organizer })]),
        ...(event.attendees ?? []).map((attendee) =>
            formatAttendee({ attendee, isAsked: method === "request" }),
        ),
        ...(event.reminder === undefined ||
        method === "cancel" ||
        method === "reply"
            ? []
            : formatReminder({ reminder: event.reminder, title })),
        "END:VEVENT",
    ];

    return lines.includes(undefined)
        ? undefined
        : {
              lines: lines as string[],
              start,
              timeZone: form.kind === "local" ? zone : undefined,
          };
}

/** Writes `DTEND`. An event with no length has none, and an all-day event without an end lasts one day. */
function formatEnd({
    event,
    start,
    form,
}: {
    event: IcsCalendarEventType;
    start: number;
    form: IcsDateFormType;
}): (string | undefined)[] {
    const end = readIcsEnd({
        event,
        start,
        allDay: form.kind === "day",
        timeZone: form.timeZone,
    });
    if (end === undefined) return [undefined];
    if (end === start) return [];
    const length = readRepeatedLength(event);
    if (form.kind === "local" && length !== undefined) return [length];
    // An end the wall time cannot name is written as a length.
    if (
        form.kind === "local" &&
        !isWallTimeOf({ instant: end, timeZone: form.timeZone })
    ) {
        return [`DURATION:PT${Math.floor((end - start) / 1000)}S`];
    }

    return [formatIcsDates({ name: "DTEND", instants: [end], form })];
}

/**
 * Writes the length of a recurring event in days as `DURATION`, or gives
 * `undefined` for another event. An end repeats with the same elapsed time,
 * so an occurrence over a clock change would end at another wall time.
 */
function readRepeatedLength({
    recurrence,
    duration,
}: IcsCalendarEventType): string | undefined {
    // iCalendar has no length in months or years.
    if (
        recurrence === undefined ||
        duration === undefined ||
        !hasCalendarUnits(duration) ||
        (duration.months ?? 0) !== 0 ||
        (duration.years ?? 0) !== 0
    ) {
        return undefined;
    }

    const days = (duration.weeks ?? 0) * 7 + (duration.days ?? 0);
    const seconds = Math.floor(clockMilliseconds(duration) / 1000);

    return `DURATION:P${days}D${seconds === 0 ? "" : `T${seconds}S`}`;
}

/** Writes `RECURRENCE-ID`, the occurrence that this event replaces. */
function formatRecurrenceId({
    event,
    form,
}: {
    event: IcsCalendarEventType;
    form: IcsDateFormType;
}): (string | undefined)[] {
    if (event.recurrenceId === undefined) return [];

    const instant = readDateInput({
        value: event.recurrenceId,
        timeZone: form.timeZone,
    })?.getTime();

    return [
        instant === undefined
            ? undefined
            : formatIcsDates({
                  name: "RECURRENCE-ID",
                  instants: [instant],
                  form,
              }),
    ];
}

/**
 * Writes `RRULE`, `RDATE` and `EXDATE`, each date in the form of `DTSTART`,
 * as RFC 5545 asks.
 */
function formatRecurrence({
    event: { recurrence },
    start,
    form,
}: {
    event: IcsCalendarEventType;
    start: number;
    form: IcsDateFormType;
}): (string | undefined)[] {
    if (recurrence === undefined) return [];

    const written = formatIcsRecurrence({
        recurrence,
        start,
        allDay: form.kind === "day",
        timeZone: form.timeZone,
    });
    if (written === undefined) return [undefined];

    return [
        written.line,
        ...[
            { name: "RDATE", dates: written.additionalDates },
            { name: "EXDATE", dates: written.excludedDates },
        ]
            .filter(({ dates }) => dates.length > 0)
            .map(({ name, dates }) =>
                formatIcsDates({
                    name,
                    instants: dates.map((date) => date.getTime()),
                    form,
                }),
            ),
    ];
}

/** A URL on one line, with its spaces percent-encoded, as a URL may not hold one. */
function formatIcsUrl(url: string): string {
    return url
        .replace(/\p{Cc}/gu, "")
        .trim()
        .replace(/\s/g, encodeURIComponent);
}

/**
 * Writes an `ATTENDEE`, or gives `undefined` when the address is not one. An
 * attendee who `isAsked` and has not answered gets `RSVP`.
 */
function formatAttendee({
    attendee,
    isAsked,
}: {
    attendee: IcsAttendeeType;
    isAsked: boolean;
}): string | undefined {
    const { role, status } = attendee;
    const isUnanswered = status === undefined || status === "needs-action";

    return formatPerson({
        name: [
            "ATTENDEE",
            ...(role === undefined ? [] : [`ROLE=${icsAttendeeRoles[role]}`]),
            ...(status === undefined
                ? []
                : [`PARTSTAT=${icsAttendeeStatuses[status]}`]),
            ...(isAsked && isUnanswered && role !== "non-participant"
                ? ["RSVP=TRUE"]
                : []),
        ].join(";"),
        person: attendee,
    });
}

/** Writes a person as a `mailto:` address with an optional name. */
function formatPerson({
    name,
    person,
}: {
    name: string;
    person: IcsPersonType;
}): string | undefined {
    if (!isMailbox(person.email)) return undefined;

    const parameter =
        person.name === undefined
            ? ""
            : `;CN=${escapeIcsParameter(person.name)}`;

    return `${name}${parameter}:mailto:${person.email}`;
}

/** Whether a text has an `@` after its first character, and no space or control character. */
export function isMailbox(value: string): boolean {
    return value.indexOf("@") > 0 && !/[\s\p{Cc}]/u.test(value);
}

/** Writes a display alarm. Minutes below zero ring after the start. */
function formatReminder({
    reminder: { minutesBefore, description },
    title,
}: {
    reminder: IcsReminderType;
    title: string | undefined;
}): (string | undefined)[] {
    if (!Number.isInteger(minutesBefore)) return [undefined];

    return [
        "BEGIN:VALARM",
        "ACTION:DISPLAY",
        `DESCRIPTION:${escapeIcsText(description ?? title ?? "Reminder")}`,
        `TRIGGER:${minutesBefore > 0 ? "-" : ""}PT${Math.abs(minutesBefore)}M`,
        "END:VALARM",
    ];
}
