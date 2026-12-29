import { isArgumentsObject } from "../utils/arguments.util.js";
import { resolveTimeZone } from "../utils/time-zone.util.js";
import type { ParseIcsCalendarArgumentsType } from "./parse-ics-calendar.type.js";
import type {
    IcsAttendeeType,
    IcsCalendarEventType,
    IcsPersonType,
    IcsReminderType,
} from "../types/ics.type.js";
import type { DurationType } from "../types/duration.type.js";
import type { RecurrenceRuleType } from "../types/recurrence.type.js";
import { measureDuration } from "../utils/duration-length.util.js";
import { parseIsoDurationText } from "../utils/duration-text.util.js";
import {
    formatIcsStamp,
    moveWallTime,
    parseIcsStamp,
} from "../utils/ics-date.util.js";
import {
    icsAttendeeRoles,
    icsAttendeeStatuses,
    icsEventStatuses,
    isMailbox,
} from "../utils/ics-format.util.js";
import { readIcsComponents, unescapeIcsText } from "../utils/ics-text.util.js";
import type { IcsComponentType, IcsLineType } from "../utils/ics-text.util.js";
import {
    findSameTimeZone,
    readFileTimeZones,
    readIcsTimeZoneName,
} from "../utils/ics-time-zone.util.js";
import type { FileTimeZoneType } from "../utils/ics-time-zone.util.js";
import { formatOffsetText } from "../utils/offset-text.util.js";
import { excludeDays, parseRecurrenceText } from "../utils/recurrence.util.js";

/** Where the dates of a calendar are read: the zone of a floating time, and the zones the file describes. */
type IcsReadingType = {
    timeZone: string;
    fileZones: ReadonlyMap<string, FileTimeZoneType>;
    /** The named zones already found for the zones of the file. */
    namedZones: Map<FileTimeZoneType, Map<string, string | undefined>>;
};

/** A date property: its instants, whether they are days, the zone its `TZID` names, and the zone of the file it is in. */
type IcsDatesType = {
    instants: number[];
    allDay: boolean;
    timeZone: string | undefined;
    fileZone?: FileTimeZoneType | undefined;
};

/**
 * Reads the events of RFC 5545 iCalendar text.
 *
 * The call takes the text itself or one arguments object. Each `VEVENT`
 * becomes an event of the shape `formatIcsCalendar` takes, and other
 * components, such as to-dos, are left out. A day, and a time without a
 * zone, are read in `timeZone`. An all-day event has it as its own
 * `timeZone`, so it stays on its day when it is used in another zone. An
 * event whose start ends in `Z` has the `timeZone` `"UTC"`, so it repeats at
 * the same UTC time. A `TZID` is an IANA name, a Windows zone name such as
 * `Eastern Standard Time`, or a name that a `VTIMEZONE` of the file
 * describes. An event in a zone of the last kind gets the fixed offset of
 * its start as `timeZone`. When it has a repeat rule and the zone changes
 * its clocks, it gets an IANA zone with the same changes instead, so it
 * keeps its wall time: the `timeZone` of the call when that fits, else the
 * first such zone by name, which can be a neighbour of the place the file
 * means. The changes are compared from the year of the start until the year
 * of `UNTIL`, or until ten years after the start or today, whichever is
 * later. With no such zone it repeats with the fixed offset. The first
 * display alarm that is set from the start becomes `reminder`. An event that
 * replaces one occurrence of a series is returned on its own, with
 * `recurrenceId`, and `RANGE` is not read. An `RDATE` that is a period gives
 * its start only, so that occurrence lasts as long as the event. An all-day
 * event whose end is not on a later day has no `end` and lasts one day. In a
 * calendar whose `METHOD` is `CANCEL`, every event has the `status`
 * `"cancelled"`.
 *
 * A `VTIMEZONE` cannot be read when one of its rules matches more than once a
 * year, or has a `COUNT` that gives more than 1,000 dates.
 *
 * An event is left out when it has no `UID` or `DTSTART`, a date, zone,
 * duration or recurrence rule that cannot be read, an end before its start,
 * a day as the start and a time as the end or the other way round, or no end
 * tag. Text without a `VCALENDAR`, or an unusable `timeZone`, gives
 * `undefined`. Nothing throws and no input is mutated.
 *
 * @returns The events, in file order, or `undefined` when the text is not a calendar.
 * @decision A repeating event in a zone the file describes follows the clock changes of that zone and does not keep the offset of its start, because a meeting at 09:00 stays at 09:00 all year.
 * @example
 * parseIcsCalendar(
 *     "BEGIN:VCALENDAR\r\nBEGIN:VEVENT\r\nUID:standup@example.com\r\nDTSTART:20261126T090000Z\r\nDTEND:20261126T093000Z\r\nSUMMARY:Stand-up\r\nEND:VEVENT\r\nEND:VCALENDAR\r\n",
 * )?.[0]?.title // "Stand-up"
 * @see {@link formatIcsCalendar} Writes events as this text.
 * @see {@link parseRecurrenceRule} Reads a recurrence rule.
 * @see {@link listCalendarEventOccurrences} Expands the events into occurrences.
 * @see {@link getTimeZoneOfWindowsName} Reads a Windows zone name.
 */
export function parseIcsCalendar(
    input: string | ParseIcsCalendarArgumentsType,
): IcsCalendarEventType[] | undefined {
    const { value, timeZone: timeZoneOption }: ParseIcsCalendarArgumentsType =
        isArgumentsObject(input) ? input : { value: input };
    const timeZone = resolveTimeZone({ timeZone: timeZoneOption });
    if (timeZone === undefined) return undefined;

    const calendars = readIcsComponents(value).filter(
        ({ name }) => name === "VCALENDAR",
    );
    if (calendars.length === 0) return undefined;

    return calendars.flatMap((calendar) => {
        const reading = {
            timeZone,
            fileZones: readFileTimeZones(calendar),
            namedZones: new Map(),
        };
        const isCancelled = calendar.lines.some(
            ({ name, value: word }) =>
                name === "METHOD" && word.trim().toUpperCase() === "CANCEL",
        );

        return calendar.children
            .filter(({ name }) => name === "VEVENT")
            .map((component) => readEvent({ component, reading, isCancelled }))
            .filter((event) => event !== undefined);
    });
}

/** Reads one event, or gives `undefined` when it has no identifier, no start, or a date or rule that cannot be read. */
function readEvent({
    component,
    reading,
    isCancelled,
}: {
    component: IcsComponentType;
    reading: IcsReadingType;
    isCancelled: boolean;
}): IcsCalendarEventType | undefined {
    const find = (name: string): IcsLineType | undefined =>
        component.lines.find((line) => line.name === name);
    const findText = (name: string): string | undefined => {
        const line = find(name);

        return line && unescapeIcsText(line.value);
    };
    const findDate = (name: string): Date | undefined => {
        const line = find(name);
        const instant = line && readDates({ line, reading })?.instants[0];

        return instant === undefined ? undefined : new Date(instant);
    };

    const uid = findText("UID");
    const startLine = find("DTSTART");
    const readStart = startLine && readDates({ line: startLine, reading });
    const start =
        readStart &&
        nameSeriesZone({
            start: readStart,
            ruleText: find("RRULE")?.value,
            reading,
        });
    const length = start && readLength({ find, start, reading });
    const recurrenceId = findDate("RECURRENCE-ID");
    const recurrence =
        start && readRecurrence({ lines: component.lines, start, reading });
    if (
        !uid ||
        start === undefined ||
        length === undefined ||
        (find("RECURRENCE-ID") !== undefined && recurrenceId === undefined) ||
        recurrence === undefined
    ) {
        return undefined;
    }

    const organizer = find("ORGANIZER");
    const sequence = find("SEQUENCE")?.value.trim();
    const attendees = component.lines
        .filter(({ name }) => name === "ATTENDEE")
        .map(readAttendee)
        .filter((attendee) => attendee !== undefined);
    const fields = {
        title: findText("SUMMARY"),
        ...length,
        description: findText("DESCRIPTION"),
        location: findText("LOCATION"),
        url: find("URL")?.value.trim(),
        status: isCancelled
            ? "cancelled"
            : findWord(icsEventStatuses, find("STATUS")?.value),
        sequence:
            sequence !== undefined && /^\d{1,15}$/.test(sequence)
                ? Number(sequence)
                : undefined,
        organizer: organizer && readPerson(organizer),
        attendees: attendees.length > 0 ? attendees : undefined,
        reminder: component.children
            .filter(({ name }) => name === "VALARM")
            .map(readReminder)
            .find((reminder) => reminder !== undefined),
        recurrence: recurrence === "none" ? undefined : recurrence,
        recurrenceId,
        // A calendar day is only that day in the zone it was read in.
        timeZone: start.allDay ? reading.timeZone : start.timeZone,
    };

    return {
        uid,
        start: new Date(start.instants[0] as number),
        allDay: start.allDay,
        ...(Object.fromEntries(
            Object.entries(fields).filter(([, value]) => value !== undefined),
        ) as Partial<IcsCalendarEventType>),
    };
}

/** Reads the dates of `DTSTART`, `RDATE` and the like, or gives `undefined` when one cannot be read. */
function readDates({
    line: { value, parameters },
    reading: { timeZone, fileZones },
}: {
    line: IcsLineType;
    reading: IcsReadingType;
}): IcsDatesType | undefined {
    // A period, `start/end`, counts by its start.
    const stamps = value.split(",").map((stamp) => stamp.trim().split("/")[0]!);
    const allDay = stamps.every((stamp) => /^\d{8}$/.test(stamp));
    const name = allDay ? undefined : parameters.get("TZID");
    const zone = name === undefined ? undefined : readIcsTimeZoneName(name);
    const fileZone =
        name === undefined || zone !== undefined
            ? undefined
            : fileZones.get(name);
    if (name !== undefined && zone === undefined && fileZone === undefined) {
        return undefined;
    }

    const instants: number[] = [];
    let fileOffset = 0;
    for (const stamp of stamps) {
        const instant = parseIcsStamp({
            stamp,
            timeZone: fileZone ? "UTC" : (zone ?? timeZone),
        })?.getTime();
        if (instant === undefined) return undefined;

        if (fileZone && !/z$/i.test(stamp)) {
            fileOffset = fileZone.offsetAt(instant);
        }

        instants.push(instant - fileOffset * 60_000);
    }

    // A stamp that ends in Z is in UTC, also when the line names a zone.
    if (/z$/i.test(stamps[0] as string)) {
        return { instants, allDay, timeZone: "UTC" };
    }

    return {
        instants,
        allDay,
        timeZone: fileZone
            ? formatOffsetText({
                  offsetMinutes: Math.round(fileOffset),
                  style: "extended",
                  useZuluForZero: false,
              })
            : zone,
        fileZone,
    };
}

/**
 * Gives a series in a zone that the file describes the named zone with the
 * same clock changes, because a rule can follow only a zone with a name. With
 * no such zone the series keeps the offset of its start.
 */
function nameSeriesZone({
    start,
    ruleText,
    reading,
}: {
    start: IcsDatesType;
    ruleText: string | undefined;
    reading: IcsReadingType;
}): IcsDatesType {
    const { fileZone, instants } = start;
    if (ruleText === undefined || fileZone === undefined) return start;

    let cache = reading.namedZones.get(fileZone);
    if (cache === undefined) {
        cache = new Map();
        reading.namedZones.set(fileZone, cache);
    }

    const untilYear = /UNTIL=(\d{4})/i.exec(ruleText)?.[1];

    return {
        ...start,
        timeZone:
            findSameTimeZone({
                fileZone,
                from: instants[0] as number,
                untilYear:
                    untilYear === undefined ? undefined : Number(untilYear),
                preferred: reading.timeZone,
                cache,
            }) ?? start.timeZone,
    };
}

/**
 * Reads `DTEND`, or `DURATION` when there is none.
 *
 * @returns An empty object for an event without a length and for an all-day event that ends on its own first day, or `undefined` when the end cannot be read, is of the other kind than the start, or is before it.
 */
function readLength({
    find,
    start,
    reading,
}: {
    find: (name: string) => IcsLineType | undefined;
    start: IcsDatesType;
    reading: IcsReadingType;
}): Pick<IcsCalendarEventType, "end" | "duration"> | undefined {
    const from = start.instants[0] as number;
    const timeZone = start.timeZone ?? reading.timeZone;
    const endLine = find("DTEND");
    const durationLine = find("DURATION");
    let to: number | undefined;
    let duration: DurationType | undefined;
    if (endLine !== undefined) {
        const end = readDates({ line: endLine, reading });
        if (end?.allDay !== start.allDay) return undefined;

        to = end.instants[0];
    } else if (durationLine !== undefined) {
        duration = parseIsoDurationText(
            // RFC 5545 allows a plus sign, which ISO 8601 does not have.
            durationLine.value.trim().replace(/^\+/, ""),
        );
        const length =
            duration &&
            measureDuration({ duration, relativeTo: from, timeZone });
        to = length === undefined ? undefined : from + length;
    } else {
        return {};
    }
    if (to === undefined || to < from) return undefined;

    const readDay = (instant: number): string | undefined =>
        formatIcsStamp({ instant, timeZone })?.slice(0, 8);
    if (start.allDay && readDay(from) === readDay(to)) return {};

    return duration === undefined ? { end: new Date(to) } : { duration };
}

/**
 * Reads `RRULE`, `RDATE` and `EXDATE`.
 *
 * @returns The rule, `"none"` when the event does not repeat, or `undefined` when a line cannot be read.
 */
function readRecurrence({
    lines,
    start,
    reading,
}: {
    lines: readonly IcsLineType[];
    start: IcsDatesType;
    reading: IcsReadingType;
}): RecurrenceRuleType | "none" | undefined {
    const rules = lines.filter(({ name }) => name === "RRULE");
    const additionalDates = readDateLines({ name: "RDATE", lines, reading });
    // A date in the `EXDATE` of a timed series names a day, not a midnight.
    const { excludedDays, timedLines } = start.allDay
        ? { excludedDays: [], timedLines: lines }
        : splitExcludedDays(lines);
    const excludedDates = readDateLines({
        name: "EXDATE",
        lines: timedLines,
        reading,
    });
    if (
        rules.length > 1 ||
        additionalDates === undefined ||
        excludedDates === undefined ||
        excludedDays === undefined
    ) {
        return undefined;
    }
    if (rules.length === 0 && additionalDates.length === 0) return "none";

    // Dates without a rule are the start once, and those dates.
    const ruleText = rules[0]?.value.trim() ?? "FREQ=DAILY;COUNT=1";
    const instant = start.instants[0] as number;
    const timeZone = start.timeZone ?? reading.timeZone;
    // The rule is read with its wall times in UTC, whatever its zone is
    // called. An `UNTIL` that ends in Z is an instant already.
    const stamp = formatIcsStamp({ instant, timeZone });
    const rule = parseRecurrenceText({
        value: `DTSTART:${start.allDay ? stamp?.slice(0, 8) : stamp}\nRRULE:${ruleText}`,
    });
    if (rule === undefined) return undefined;

    const isUntilExact = !start.allDay && /UNTIL=\w+Z/i.test(ruleText);

    const series: RecurrenceRuleType = {
        ...rule,
        start: new Date(instant),
        timeZone,
        ...(rule.until === undefined || isUntilExact
            ? {}
            : {
                  until: new Date(
                      moveWallTime({
                          instant: rule.until.getTime(),
                          from: "UTC",
                          to: timeZone,
                      }),
                  ),
              }),
        ...(additionalDates.length === 0 ? {} : { additionalDates }),
        ...(excludedDates.length === 0 ? {} : { excludedDates }),
    };

    return excludeDays({ rule: series, days: excludedDays });
}

/** Reads every date of the lines with a name. */
function readDateLines({
    name,
    lines,
    reading,
}: {
    name: string;
    lines: readonly IcsLineType[];
    reading: IcsReadingType;
}): Date[] | undefined {
    const dates: Date[] = [];
    for (const line of lines) {
        if (line.name !== name) continue;

        const read = readDates({ line, reading });
        if (read === undefined) return undefined;

        for (const instant of read.instants) dates.push(new Date(instant));
    }

    return dates;
}

/**
 * Takes the dates out of the `EXDATE` lines.
 *
 * @returns The other lines, and the UTC midnight of each date, or no days when a date is not real.
 */
function splitExcludedDays(lines: readonly IcsLineType[]): {
    excludedDays: number[] | undefined;
    timedLines: IcsLineType[];
} {
    const excludedDays: number[] = [];
    const timedLines: IcsLineType[] = [];
    let isReadable = true;
    for (const line of lines) {
        if (line.name !== "EXDATE") {
            timedLines.push(line);
            continue;
        }

        const timed: string[] = [];
        for (const stamp of line.value.split(",")) {
            if (!/^\d{8}$/.test(stamp.trim())) {
                timed.push(stamp);
                continue;
            }

            const day = parseIcsStamp({
                stamp: stamp.trim(),
                timeZone: "UTC",
            });
            if (day === undefined) isReadable = false;
            else excludedDays.push(day.getTime());
        }

        if (timed.length > 0) {
            timedLines.push({ ...line, value: timed.join(",") });
        }
    }

    return {
        excludedDays: isReadable ? excludedDays : undefined,
        timedLines,
    };
}

/** Reads an `ATTENDEE`, or gives `undefined` when its value is not an email address. */
function readAttendee(line: IcsLineType): IcsAttendeeType | undefined {
    const person = readPerson(line);
    if (person === undefined) return undefined;

    const role = findWord(icsAttendeeRoles, line.parameters.get("ROLE"));
    const status = findWord(
        icsAttendeeStatuses,
        line.parameters.get("PARTSTAT"),
    );

    return {
        ...person,
        ...(role === undefined ? {} : { role }),
        ...(status === undefined ? {} : { status }),
    };
}

/** Finds the key whose iCalendar word is `value`, in any case. */
function findWord<Key extends string>(
    words: Readonly<Record<Key, string>>,
    value: string | undefined,
): Key | undefined {
    const word = value?.trim().toUpperCase();

    return (Object.keys(words) as Key[]).find((key) => words[key] === word);
}

/** Reads a `mailto:` address and its name. */
function readPerson({
    value,
    parameters,
}: IcsLineType): IcsPersonType | undefined {
    const email = value.trim().replace(/^mailto:/i, "");
    if (!isMailbox(email)) return undefined;

    const name = parameters.get("CN");

    return name === undefined ? { email } : { email, name };
}

/** Reads a display alarm that rings at a distance from the start. */
function readReminder({
    lines,
}: IcsComponentType): IcsReminderType | undefined {
    const find = (name: string): IcsLineType | undefined =>
        lines.find((line) => line.name === name);
    const trigger = find("TRIGGER");
    const action = find("ACTION")?.value.trim().toUpperCase();
    if (
        trigger === undefined ||
        trigger.parameters.get("RELATED")?.toUpperCase() === "END" ||
        (action !== undefined && action !== "DISPLAY")
    ) {
        return undefined;
    }

    const duration = parseIsoDurationText(
        trigger.value.trim().replace(/^\+/, ""),
    );
    const length =
        duration &&
        measureDuration({ duration, relativeTo: undefined, timeZone: "UTC" });
    if (length === undefined) return undefined;

    const description = find("DESCRIPTION");

    return {
        minutesBefore: Math.round(-length / 60_000) + 0,
        ...(description === undefined
            ? {}
            : { description: unescapeIcsText(description.value) }),
    };
}
