import { describe, expect, it } from "vitest";
import { listCalendarEventOccurrences } from "../list-calendar-event-occurrences/list-calendar-event-occurrences.js";
import { parseIcsCalendar } from "../parse-ics-calendar/parse-ics-calendar.js";
import type { IcsCalendarEventType } from "../types/ics.type.js";
import { listRecurrenceOccurrences } from "../list-recurrence-occurrences/list-recurrence-occurrences.js";
import type { RecurrenceRuleType } from "../types/recurrence.type.js";
import { formatIcsCalendar } from "./format-ics-calendar.js";

const now = "2026-11-26T08:00:00Z";

describe("formatIcsCalendar", () => {
    it("writes a one-off UTC event that calendars can import", () => {
        const text = formatIcsCalendar({
            events: [
                {
                    uid: "standup@example.com",
                    title: "Stand-up",
                    start: "2026-11-26T09:00:00Z",
                    end: "2026-11-26T09:30:00Z",
                },
            ],
            now,
            timeZone: "UTC",
        });
        expect(text).toContain("BEGIN:VCALENDAR\r\n");
        expect(text).toContain("DTSTART:20261126T090000Z");
        expect(text).toContain("DTEND:20261126T093000Z");
        expect(text).toContain("DTSTAMP:20261126T080000Z");
        expect(text?.includes("\n") && !text.includes("\r\n")).toBe(false);
    });

    it("escapes text, folds long lines, and keeps a line break from starting a property", () => {
        const text = formatIcsCalendar({
            events: [
                {
                    uid: "note@example.com",
                    title: "A; B, C\\D",
                    description: "first\nSUMMARY:injected",
                    start: "2026-11-26T09:00:00Z",
                    location: "x".repeat(80),
                },
            ],
            now,
            timeZone: "UTC",
        });
        expect(text).toContain("SUMMARY:A\\; B\\, C\\\\D");
        expect(text).toContain("DESCRIPTION:first\\nSUMMARY:injected");
        expect(text).not.toMatch(/\r\nSUMMARY:injected/);
        const folded = text
            ?.split("\r\n")
            .find((line) => line.startsWith("LOCATION:"));
        expect(folded).toBeDefined();
        expect(
            new TextEncoder().encode(folded ?? "").length,
        ).toBeLessThanOrEqual(75);
    });

    it("folds by the UTF-8 size of a character and never splits one", () => {
        const title = "aé€😀".repeat(30);
        const text = formatIcsCalendar({
            events: [{ uid: "a", title, start: "2026-11-26T09:00:00Z" }],
            now,
            timeZone: "UTC",
        })!;
        const lines = text.split("\r\n");
        const sizes = lines.map(
            (line) => new TextEncoder().encode(line).length,
        );

        expect(Math.max(...sizes)).toBeLessThanOrEqual(75);
        expect(text.replaceAll("\r\n ", "")).toContain(`SUMMARY:${title}\r\n`);
    });

    it("writes one VTIMEZONE for several series in the same zone", () => {
        const series = (uid: string, start: string) => ({
            uid,
            title: uid,
            start,
            recurrence: {
                start: new Date(start),
                frequency: "weekly" as const,
                timeZone: "America/New_York",
            },
        });
        const text = formatIcsCalendar({
            events: [
                series("a", "2026-03-09T14:00:00Z"),
                series("b", "2026-05-04T14:00:00Z"),
            ],
            now,
            timeZone: "UTC",
        });

        expect(text?.match(/BEGIN:VTIMEZONE/g)).toHaveLength(1);
        expect(text?.match(/BEGIN:VEVENT/g)).toHaveLength(2);
    });

    it("writes an all-day event with an exclusive DATE end", () => {
        const text = formatIcsCalendar({
            events: [
                {
                    uid: "holiday@example.com",
                    title: "Holiday",
                    start: "2026-11-26",
                    allDay: true,
                },
            ],
            now,
            timeZone: "UTC",
        });
        expect(text).toContain("DTSTART;VALUE=DATE:20261126");
        expect(text).toContain("DTEND;VALUE=DATE:20261127");
    });

    it("writes a recurring event with TZID and VTIMEZONE", () => {
        const text = formatIcsCalendar({
            events: [
                {
                    uid: "weekly@example.com",
                    title: "Weekly",
                    start: "2026-03-09T14:00:00Z",
                    recurrence: {
                        start: new Date("2026-03-09T14:00:00Z"),
                        frequency: "weekly",
                        timeZone: "America/New_York",
                    },
                },
            ],
            now,
            timeZone: "America/New_York",
        });
        expect(text).toContain("BEGIN:VTIMEZONE");
        expect(text).toContain("TZID:America/New_York");
        expect(text).toContain("DTSTART;TZID=America/New_York:20260309T100000");
        expect(text).toContain("RRULE:FREQ=WEEKLY");
    });

    it("round-trips through parseIcsCalendar", () => {
        const events = [
            {
                uid: "meet@example.com",
                title: "Meet",
                start: "2026-11-26T15:00:00Z",
                end: "2026-11-26T16:00:00Z",
                description: "Room; 1",
                location: "Hall",
                status: "confirmed" as const,
                organizer: { email: "host@example.com", name: "Host" },
                attendees: [
                    {
                        email: "guest@example.com",
                        name: "Guest",
                        role: "required" as const,
                    },
                ],
                reminder: { minutesBefore: 15 },
            },
        ];
        const text = formatIcsCalendar({
            events,
            now,
            timeZone: "UTC",
        });
        const parsed = parseIcsCalendar({
            value: text as string,
            timeZone: "UTC",
        });
        expect(parsed).toHaveLength(1);
        expect(parsed?.[0]?.uid).toBe("meet@example.com");
        expect(parsed?.[0]?.title).toBe("Meet");
        expect(parsed?.[0]?.description).toBe("Room; 1");
        expect(parsed?.[0]?.status).toBe("confirmed");
        expect(parsed?.[0]?.reminder?.minutesBefore).toBe(15);
        expect((parsed?.[0]?.start as Date).toISOString()).toBe(
            "2026-11-26T15:00:00.000Z",
        );
    });

    it("describes the zone of a recurring event from before it to ten years ahead", () => {
        const text = formatIcsCalendar({
            events: [
                {
                    uid: "a",
                    start: "2026-03-09T14:00:00Z",
                    timeZone: "America/New_York",
                    recurrence: {
                        start: new Date("2026-03-09T14:00:00Z"),
                        frequency: "weekly",
                    },
                },
            ],
            now,
            timeZone: "UTC",
        });

        expect(text?.split("\r\n").slice(4, 25)).toEqual([
            "BEGIN:VTIMEZONE",
            "TZID:America/New_York",
            "BEGIN:STANDARD",
            "DTSTART:20241231T190000",
            "TZOFFSETFROM:-0500",
            "TZOFFSETTO:-0500",
            "END:STANDARD",
            "BEGIN:DAYLIGHT",
            "DTSTART:20250309T020000",
            "TZOFFSETFROM:-0500",
            "TZOFFSETTO:-0400",
            "RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=2SU",
            "END:DAYLIGHT",
            "BEGIN:STANDARD",
            "DTSTART:20251102T020000",
            "TZOFFSETFROM:-0400",
            "TZOFFSETTO:-0500",
            "RRULE:FREQ=YEARLY;BYMONTH=11;BYDAY=1SU",
            "END:STANDARD",
            "END:VTIMEZONE",
            "BEGIN:VEVENT",
        ]);
    });

    it("lists the changes of a zone one by one when they follow no yearly weekday", () => {
        const text = formatIcsCalendar({
            events: [
                {
                    uid: "a",
                    start: "2026-03-09T14:00:00Z",
                    timeZone: "Asia/Jerusalem",
                    recurrence: { start: new Date(0), frequency: "weekly" },
                },
            ],
            now,
        });

        expect(text).toMatch(/BEGIN:DAYLIGHT\r\nDTSTART:20250328T020000/);
        expect(text).toContain("RDATE:20260327T020000,20270326T020000");
    });

    it("writes the dates of a repeating all-day event as days", () => {
        const text = formatIcsCalendar({
            events: [
                {
                    uid: "a",
                    start: "2026-03-01",
                    allDay: true,
                    timeZone: "America/New_York",
                    recurrence: {
                        start: new Date(0),
                        frequency: "daily",
                        until: new Date("2026-03-20T04:00:00Z"),
                        excludedDates: [new Date("2026-03-09T04:00:00Z")],
                    },
                },
            ],
            now,
        });

        expect(text).toContain("DTSTART;VALUE=DATE:20260301\r\n");
        expect(text).toContain("DTEND;VALUE=DATE:20260302\r\n");
        expect(text).toContain("RRULE:FREQ=DAILY;UNTIL=20260320\r\n");
        expect(text).toContain("EXDATE;VALUE=DATE:20260309\r\n");
        expect(text).not.toContain("VTIMEZONE");
    });

    it("writes a duration as the end, and no end for an event without a length", () => {
        const start = "2026-11-26T09:00:00Z";
        const write = (event: object): string | undefined =>
            formatIcsCalendar({ events: [{ uid: "a", start, ...event }], now });

        expect(write({ duration: { hours: 2 } })).toContain(
            "DTEND:20261126T110000Z",
        );
        expect(write({})).not.toContain("DTEND");
        expect(write({ end: start })).not.toContain("DTEND");
    });

    it("keeps a URL as it is, without its line breaks", () => {
        const text = formatIcsCalendar({
            events: [
                {
                    uid: "a",
                    start: "2026-11-26T09:00:00Z",
                    url: "https://example.com/?a=1,2;3\r\nSUMMARY:injected",
                },
            ],
            now,
        });

        expect(text).toContain(
            "URL:https://example.com/?a=1,2;3SUMMARY:injected\r\n",
        );
    });

    it("percent-encodes the spaces of a URL", () => {
        const text = formatIcsCalendar({
            events: [
                {
                    uid: "a",
                    start: "2026-11-26T09:00:00Z",
                    url: " https://example.com/Team Plan.pdf?q=a b ",
                },
            ],
            now,
        });

        expect(text).toContain(
            "URL:https://example.com/Team%20Plan.pdf?q=a%20b\r\n",
        );
    });

    it.each([
        ["an empty uid", { uid: "" }],
        ["an end before the start", { end: "2026-11-26T08:00:00Z" }],
        [
            "an end and a duration",
            { end: "2026-11-27", duration: { hours: 1 } },
        ],
        ["a negative duration", { duration: { hours: -1 } }],
        ["an all-day end on the same day", { allDay: true, end: "2026-11-26" }],
        ["an address without @", { organizer: { email: "host" } }],
        [
            "an address with a line break",
            { attendees: [{ email: "a@example.com\r\nX:1" }] },
        ],
        ["a part of a minute", { reminder: { minutesBefore: 0.5 } }],
        ["an unknown zone", { timeZone: "Nowhere/None" }],
        ["a date it cannot read", { recurrenceId: "someday" }],
        [
            "a rule that breaks RFC 5545",
            {
                recurrence: {
                    start: new Date(0),
                    frequency: "daily",
                    interval: 0,
                },
            },
        ],
        ["a year of five digits", { start: new Date(Date.UTC(12_000, 0, 1)) }],
    ])("gives undefined for %s", (_, event) => {
        expect(
            formatIcsCalendar({
                events: [
                    {
                        uid: "a",
                        start: "2026-11-26T09:00:00Z",
                        ...event,
                    } as IcsCalendarEventType,
                ],
                now,
                timeZone: "UTC",
            }),
        ).toBeUndefined();
    });

    it("writes the recurrenceId of a replacement as a day of its series", () => {
        const text = formatIcsCalendar({
            events: [
                {
                    uid: "k",
                    allDay: true,
                    start: "2026-05-01",
                    timeZone: "America/New_York",
                    recurrence: { start: new Date(0), frequency: "daily" },
                },
                {
                    uid: "k",
                    allDay: true,
                    recurrenceId: new Date("2026-05-02T04:00:00Z"),
                    start: "2026-05-09",
                },
            ],
            now,
            timeZone: "America/Los_Angeles",
        });
        expect(text).toContain("RECURRENCE-ID;VALUE=DATE:20260502");
    });

    describe("invitations", () => {
        const now = "2026-11-01T00:00:00Z";
        const organizer = { email: "ann@example.com" };
        const meeting = {
            uid: "meeting@example.com",
            title: "Review",
            start: "2026-11-26T09:00:00Z",
            organizer,
            reminder: { minutesBefore: 10 },
        };
        const bob = { email: "bob@example.com" };

        it("writes a request that asks for an answer", () => {
            const text = formatIcsCalendar({
                events: [
                    {
                        ...meeting,
                        sequence: 2,
                        attendees: [
                            bob,
                            { email: "cy@example.com", status: "accepted" },
                            { email: "di@x.com", role: "non-participant" },
                        ],
                    },
                ],
                now,
                method: "request",
            })?.replaceAll("\r\n ", "");
            expect(text).toContain("\r\nMETHOD:REQUEST\r\n");
            expect(text).toContain("\r\nSEQUENCE:2\r\n");
            expect(text).toContain("ATTENDEE;RSVP=TRUE:mailto:bob@example.com");
            expect(text).toContain("ATTENDEE;PARTSTAT=ACCEPTED:mailto:cy");
            expect(text).toContain("ATTENDEE;ROLE=NON-PARTICIPANT:mailto:di");
            expect(text).toContain("BEGIN:VALARM");
        });

        it("writes a cancellation and an answer that read back", () => {
            const cancel = formatIcsCalendar({
                events: [{ ...meeting, sequence: 3, status: "confirmed" }],
                now,
                method: "cancel",
            }) as string;
            expect(cancel).toContain("METHOD:CANCEL");
            expect(cancel).not.toContain("VALARM");
            expect(parseIcsCalendar(cancel)?.[0]).toMatchObject({
                status: "cancelled",
                sequence: 3,
            });
            expect(
                parseIcsCalendar(
                    cancel.replace("STATUS:CANCELLED\r\n", ""),
                )?.[0]?.status,
            ).toBe("cancelled");

            const reply = formatIcsCalendar({
                events: [
                    { ...meeting, attendees: [{ ...bob, status: "declined" }] },
                ],
                now,
                method: "reply",
            }) as string;
            expect(reply).toContain("METHOD:REPLY");
            expect(parseIcsCalendar(reply)?.[0]?.attendees).toEqual([
                { ...bob, status: "declined" },
            ]);
        });

        it("writes a publication without people", () => {
            expect(
                formatIcsCalendar({
                    events: [{ uid: "a", start: now }],
                    now,
                    method: "publish",
                }),
            ).toContain("METHOD:PUBLISH");
        });

        it("gives undefined for events that do not fit the method", () => {
            const { organizer: _organizer, ...unowned } = meeting;
            const attendees = [{ ...bob, status: "accepted" as const }];
            const write = (
                method: "request" | "cancel" | "reply",
                events: IcsCalendarEventType[],
            ): string | undefined => formatIcsCalendar({ events, now, method });

            expect(write("request", [meeting])).toBeUndefined();
            expect(
                write("request", [{ ...unowned, attendees }]),
            ).toBeUndefined();
            expect(write("cancel", [unowned])).toBeUndefined();
            expect(write("cancel", [])).toBeUndefined();
            expect(
                write("cancel", [meeting, { ...meeting, uid: "other" }]),
            ).toBeUndefined();
            expect(write("reply", [meeting])).toBeUndefined();
            expect(
                write("reply", [{ ...meeting, attendees: [bob] }]),
            ).toBeUndefined();
            expect(
                write("reply", [
                    { ...meeting, attendees: [...attendees, ...attendees] },
                ]),
            ).toBeUndefined();
            expect(
                write("cancel", [{ ...meeting, sequence: 1.5 }]),
            ).toBeUndefined();
            expect(
                write("cancel", [{ ...meeting, sequence: -1 }]),
            ).toBeUndefined();
        });
    });

    describe("formatIcsCalendar when clocks go back", () => {
        // Clocks in New York go from 02:00 back to 01:00 on 2026-11-01.
        const series = {
            uid: "a",
            start: "2026-11-01T04:30:00Z",
            timeZone: "America/New_York",
            recurrence: {
                start: new Date("2026-11-01T04:30:00Z"),
                frequency: "weekly" as const,
                count: 2,
            },
        };

        it("writes the length of a series that ends in the second pass", () => {
            const text = formatIcsCalendar([
                { ...series, end: "2026-11-01T06:30:00Z" },
            ])!;

            expect(text).toContain(
                "DTSTART;TZID=America/New_York:20261101T003000",
            );
            expect(text).toContain("DURATION:PT7200S");
            expect(text).not.toContain("DTEND");
            expect(parseIcsCalendar(text)![0]).toMatchObject({
                start: new Date(series.start),
                duration: { seconds: 7200 },
            });
            expect(
                formatIcsCalendar([{ ...series, end: "2026-11-01T05:30:00Z" }]),
            ).toContain("DTEND;TZID=America/New_York:20261101T013000");
        });

        it("writes an added date of the second pass in UTC", () => {
            expect(
                formatIcsCalendar([
                    {
                        ...series,
                        recurrence: {
                            ...series.recurrence,
                            additionalDates: [new Date("2026-11-01T06:30:00Z")],
                        },
                    },
                ]),
            ).toContain("RDATE:20261101T063000Z");
        });

        it("gives undefined for a series that starts in the second pass", () => {
            expect(
                formatIcsCalendar([
                    { ...series, start: "2026-11-01T06:30:00Z" },
                ]),
            ).toBeUndefined();
            expect(
                formatIcsCalendar([
                    { ...series, start: "2026-11-01T05:30:00Z" },
                ]),
            ).toBeDefined();
        });
    });

    it("keeps the wall time of the end of a recurring event a day long", () => {
        const start = "2027-03-13T12:00-05:00";
        const timeZone = "America/New_York";
        const event = {
            uid: "a",
            start,
            timeZone,
            duration: { days: 1 },
            recurrence: {
                start: new Date(start),
                frequency: "weekly" as const,
                count: 3,
                timeZone,
            },
        };
        const text = formatIcsCalendar({ events: [event], now, timeZone });
        const read = (events: IcsCalendarEventType[]): string[] | undefined =>
            listCalendarEventOccurrences({
                events,
                start: "2027-03-01T00:00:00Z",
                end: "2027-05-01T00:00:00Z",
                timeZone,
            })?.map((occurrence) => occurrence.end.toISOString());

        expect(text).toContain("DURATION:P1D\r\n");
        expect(text).not.toContain("DTEND");
        expect(read([event])).toHaveLength(3);
        expect(read(parseIcsCalendar(text ?? "") ?? [])).toEqual(read([event]));
    });
});

describe("formatIcsCalendar with a start its rule does not give", () => {
    it("writes the start as it is, and does not list it as an occurrence", () => {
        // 2024-03-13 is a Wednesday.
        const start = "2024-03-13T09:00:00Z";
        const recurrence: RecurrenceRuleType = {
            frequency: "weekly",
            byWeekday: [{ weekday: 1 }],
            count: 1,
            start: new Date(start),
            timeZone: "UTC",
        };
        const event = {
            uid: "a",
            title: "Stand-up",
            start,
            end: "2024-03-13T10:00:00Z",
            timeZone: "UTC",
            recurrence,
        };

        expect(formatIcsCalendar([event])).toContain(
            "DTSTART:20240313T090000Z",
        );
        expect(
            listRecurrenceOccurrences({
                rule: recurrence,
                start: "2024-03-01",
                end: "2024-04-01",
            })?.map((date) => date.toISOString()),
        ).toEqual(["2024-03-18T09:00:00.000Z"]);
    });

    it("writes a decimal fraction of an hour in a repeating length in full", () => {
        const text = formatIcsCalendar({
            events: [
                {
                    uid: "u",
                    start: "2026-01-01T00:00:00Z",
                    duration: { days: 1, hours: 1.005 },
                    recurrence: {
                        start: new Date("2026-01-01T00:00:00Z"),
                        frequency: "daily",
                        count: 2,
                    },
                },
            ],
            timeZone: "America/New_York",
        });

        expect(text).toContain("DURATION:P1DT3618S");
    });
});
