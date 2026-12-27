import { describe, expect, it } from "vitest";
import type { RecurrenceRuleType } from "../types/recurrence.type.js";
import { createCalendarLink } from "./create-calendar-link.js";
import type {
    CalendarLinkEventType,
    CalendarLinkProviderType,
} from "./create-calendar-link.type.js";

const standUp: CalendarLinkEventType = {
    title: "Stand-up & plan",
    start: "2026-11-26T09:00:00Z",
    end: "2026-11-26T09:30:00Z",
    description: "Line one\nLine two?",
    location: "Room A+B",
};
const providers: readonly CalendarLinkProviderType[] = [
    "google",
    "outlook",
    "office365",
    "yahoo",
];

describe("createCalendarLink", () => {
    it("writes a Google link", () => {
        expect(read({ event: standUp, provider: "google" })).toEqual({
            page: "https://calendar.google.com/calendar/render",
            action: "TEMPLATE",
            dates: "20261126T090000Z/20261126T093000Z",
            text: "Stand-up & plan",
            details: "Line one\nLine two?",
            location: "Room A+B",
        });
    });

    it("names the zone of the event in a Google link", () => {
        expect(
            read({
                event: { ...standUp, timeZone: "Asia/Kolkata" },
                provider: "google",
            }),
        ).toMatchObject({
            dates: "20261126T143000/20261126T150000",
            ctz: "Asia/Kolkata",
        });
    });

    it("writes UTC times in a Google link for a fixed offset", () => {
        const link = read({
            event: { ...standUp, timeZone: "+05:30" },
            provider: "google",
        });

        expect(link?.dates).toBe("20261126T090000Z/20261126T093000Z");
        expect(link).not.toHaveProperty("ctz");
    });

    it.each([
        ["outlook", "https://outlook.live.com/calendar/deeplink/compose"],
        ["office365", "https://outlook.office.com/calendar/deeplink/compose"],
    ] as const)("writes an %s link", (provider, page) => {
        expect(
            read({ event: { ...standUp, timeZone: "Asia/Kolkata" }, provider }),
        ).toEqual({
            page,
            path: "/calendar/action/compose",
            rru: "addevent",
            startdt: "2026-11-26T09:00:00Z",
            enddt: "2026-11-26T09:30:00Z",
            subject: "Stand-up & plan",
            body: "Line one\nLine two?",
            location: "Room A+B",
        });
    });

    it("writes the wall time of the event in a Yahoo link", () => {
        expect(
            read({
                event: { ...standUp, timeZone: "Asia/Kolkata" },
                provider: "yahoo",
            }),
        ).toEqual({
            page: "https://calendar.yahoo.com/",
            v: "60",
            ST: "20261126T143000",
            ET: "20261126T150000",
            TITLE: "Stand-up & plan",
            DESC: "Line one\nLine two?",
            in_loc: "Room A+B",
        });
    });

    it.each([
        ["google", "UTC", { dates: "20261126/20261127" }],
        ["google", "Asia/Kolkata", { dates: "20261126/20261127" }],
        ["google", "-09:30", { dates: "20261126/20261127" }],
        [
            "outlook",
            "Asia/Kolkata",
            { startdt: "2026-11-26", enddt: "2026-11-27", allday: "true" },
        ],
        ["yahoo", "Asia/Kolkata", { ST: "20261126", DUR: "allday" }],
    ] as const)(
        "writes one all-day event for %s in %s",
        (provider, timeZone, expected) => {
            const link = read({
                event: { start: "2026-11-26", allDay: true },
                provider,
                timeZone,
            });

            expect(link).toMatchObject(expected);
            expect(link).not.toHaveProperty("ET");
            expect(link).not.toHaveProperty("ctz");
        },
    );

    it.each([
        ["google", { dates: "20261126/20261129" }],
        ["office365", { startdt: "2026-11-26", enddt: "2026-11-29" }],
        ["yahoo", { ST: "20261126", ET: "20261129" }],
    ] as const)("writes an exclusive end day for %s", (provider, expected) => {
        const link = read({
            event: {
                start: "2026-11-26",
                duration: { days: 3 },
                allDay: true,
            },
            provider,
            timeZone: "America/New_York",
        });

        expect(link).toMatchObject(expected);
        expect(link).not.toHaveProperty("DUR");
    });

    it("leaves out the fields the event does not have", () => {
        expect(
            read({
                event: { start: "2026-11-26T09:00:00Z" },
                provider: "google",
            }),
        ).toEqual({
            page: "https://calendar.google.com/calendar/render",
            action: "TEMPLATE",
            dates: "20261126T090000Z/20261126T090000Z",
        });
    });

    it("replaces half of a surrogate pair instead of throwing", () => {
        expect(
            read({
                event: { ...standUp, title: "Party \uD83C" },
                provider: "google",
            })?.text,
        ).toBe("Party \uFFFD");
    });

    describe("a recurrence", () => {
        const weekly: RecurrenceRuleType = {
            start: new Date(0),
            frequency: "weekly",
            byWeekday: [{ weekday: 1 }],
        };

        it("is written for Google in the zone of the event", () => {
            expect(
                read({
                    event: {
                        start: "2026-11-29T20:30:00Z",
                        timeZone: "Asia/Kolkata",
                        recurrence: weekly,
                    },
                    provider: "google",
                }),
            ).toMatchObject({
                dates: "20261130T020000/20261130T020000",
                ctz: "Asia/Kolkata",
                recur: "RRULE:FREQ=WEEKLY;BYDAY=MO",
            });
        });

        it.each(["UTC", "+00:00"])("names UTC for %s", (timeZone) => {
            expect(
                read({
                    event: { ...standUp, timeZone, recurrence: weekly },
                    provider: "google",
                }),
            ).toMatchObject({
                dates: "20261126T090000/20261126T093000",
                ctz: "UTC",
            });
        });

        it("ends an all-day event on a day", () => {
            expect(
                read({
                    event: {
                        start: "2026-11-30",
                        allDay: true,
                        recurrence: {
                            ...weekly,
                            until: new Date("2026-12-20T18:30:00Z"),
                        },
                    },
                    provider: "google",
                    timeZone: "Asia/Kolkata",
                })?.recur,
            ).toBe("RRULE:FREQ=WEEKLY;UNTIL=20261221;BYDAY=MO");
        });

        it.each(["outlook", "office365", "yahoo"] as const)(
            "gives no %s link",
            (provider) => {
                expect(
                    read({
                        event: { ...standUp, recurrence: weekly },
                        provider,
                    }),
                ).toBeUndefined();
            },
        );

        it.each([
            { additionalDates: [new Date("2026-11-28T09:00:00Z")] },
            { excludedDates: [new Date("2026-11-30T09:00:00Z")] },
            { interval: 0 },
        ])("gives no Google link with %o", (part) => {
            expect(
                read({
                    event: { ...standUp, recurrence: { ...weekly, ...part } },
                    provider: "google",
                }),
            ).toBeUndefined();
        });

        it("gives no Google link for a timed event in a fixed offset", () => {
            const event = {
                ...standUp,
                timeZone: "+05:30",
                recurrence: weekly,
            };

            expect(read({ event, provider: "google" })).toBeUndefined();
            expect(
                read({
                    event: {
                        ...event,
                        start: "2026-11-30",
                        end: "2026-12-01",
                        allDay: true,
                    },
                    provider: "google",
                }),
            ).toMatchObject({ dates: "20261130/20261201" });
        });
    });

    it.each<[string, Partial<CalendarLinkEventType>]>([
        ["both an end and a duration", { duration: { hours: 1 } }],
        ["an end before the start", { end: "2026-11-26T08:00:00Z" }],
        ["an all-day end on the same day", { allDay: true }],
        ["a start that is not a date", { start: "2026-02-30" }],
        ["an unknown zone", { timeZone: "Not/AZone" }],
        [
            "a year of five digits",
            { start: Date.UTC(10000, 0, 1), end: Date.UTC(10000, 0, 2) },
        ],
    ])("gives undefined for %s", (_, part) => {
        for (const provider of providers) {
            expect(
                read({ event: { ...standUp, ...part }, provider }),
            ).toBeUndefined();
        }
    });
});

/** The page and the decoded parameters of a link. */
function read({
    timeZone = "UTC",
    ...rest
}: {
    event: CalendarLinkEventType;
    provider: CalendarLinkProviderType;
    timeZone?: string;
}): Record<string, string> | undefined {
    const link = createCalendarLink({ ...rest, timeZone });
    if (link === undefined) return undefined;

    const { origin, pathname, searchParams } = new URL(link);

    return {
        page: `${origin}${pathname}`,
        ...Object.fromEntries(searchParams),
    };
}

describe("createCalendarLink when clocks go back", () => {
    // Clocks in New York go from 02:00 back to 01:00 on 2026-11-01.
    const event = {
        start: "2026-11-01T05:30:00Z",
        end: "2026-11-01T06:30:00Z",
        timeZone: "America/New_York",
    };

    it("writes a one-off event for Google in UTC", () => {
        const link = createCalendarLink({ event, provider: "google" })!;

        expect(new URL(link).searchParams.get("dates")).toBe(
            "20261101T053000Z/20261101T063000Z",
        );
        expect(link).not.toContain("ctz");
    });

    it("gives undefined for a series Google would read an hour off", () => {
        expect(
            createCalendarLink({
                event: {
                    ...event,
                    recurrence: {
                        start: new Date(event.start),
                        frequency: "weekly",
                    },
                },
                provider: "google",
            }),
        ).toBeUndefined();
    });
});
